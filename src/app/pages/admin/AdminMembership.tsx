import { useEffect, useRef, useState, type FormEvent } from "react";
import { AdminCheckboxFilter, AdminListToolbar } from "../../components/admin/AdminListToolbar";
import { useSearchParams } from "react-router";
import { ManualMemberRegistration, RegistrationCandidates } from "../../components/admin/ManualMemberRegistration";
import { MemberIdentityPanel } from "../../components/admin/MemberIdentityPanel";
import { AdminReverifyDialog } from "../../components/admin/AdminReverifyDialog";
import { ApiError } from "../../lib/api/client";
import { useAdminAction } from "../../components/layouts/AdminLayout";
import { MemberRosterImport } from "../../components/admin/MemberRosterImport";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import {
  dateLabel, membershipApi, membershipKinds, membershipStatuses, won,
  type LedgerIntegrity, type MembershipKind, type RegistrationReview, type MembershipApplicationDetail, type MembershipApplicationListItem, type RegisteredMember, type ShareMovement,
} from "../../lib/api/membership";

const input = "min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";
const button = "min-h-10 rounded-lg bg-[#204d40] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const labels: Record<string, string> = {
  name: "신청인", phone: "등록 연락처", address: "주소", birth_date: "생년월일", email: "이메일",
  member_type: "조합원 유형", organization: "법인·단체명", registration: "등록번호",
  member_no: "신청 조합원 번호", amount: "출자금 신청액", reduced_contribution: "우대 출자금 대상 확인", depositor: "입금자명", reason: "탈퇴 사유",
  member_joined_on: "조합 가입일 (신청인 기재)", withdrawal_reasons: "탈퇴 사유",
  refund_mode: "출자금 처리 방법", refund_amount: "요청 환급액", bank: "금융기관", account: "계좌번호",
  reported_balance: "누적 출자금 (신청인 기재)", requested_on: "신청일", refund_acknowledged: "출자금 환급 안내 확인",
  account_holder: "예금주", signature: "신청인 서명", privacy_consent: "개인정보 수집·이용",
  terms_confirmed: "절차 확인", optional_contact: "소식 안내 동의",
  payment_acknowledged: "입금 안내 확인", withdrawal_acknowledged: "탈퇴·환급 안내 확인",
};
const registrationMethods = { online: "온라인 승인", manual: "직접 등록", excel: "엑셀 승인", legacy: "기존 등록" };

function useLocalRegistry() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let live = true;
    membershipApi.registryAvailable().then(({ data }) => { if (live) setEnabled(data.manual); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return enabled;
}

const memberStatuses = { active: "가입 완료", withdrawal_pending: "탈퇴 처리 중", withdrawn: "탈퇴 완료" };
const values: Record<string, string> = { individual: "개인", organization: "법인·단체", full: "전액 환급", partial: "일부 환급 및 나머지 후원", donate: "전액 후원" };

function fieldValue(key: string, value: MembershipApplicationDetail["details"][string]) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "동의·확인함" : "동의하지 않음";
  if (typeof value === "number") return key.endsWith("amount") || key === "reported_balance" ? won(value) : value;
  return value ? values[value] ?? value : "—";
}

function useListing<T>(load: (query: URLSearchParams) => Promise<{ data: T[]; meta: { totalPages: number } | null }>, kind?: string, filters = "") {
  const [rows, setRows] = useState<T[]>([]);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ q: search, page: String(page) });
    if (kind) query.set("kind", kind);
    for (const [key, value] of new URLSearchParams(filters)) query.append(key, value);
    load(query).then(({ data, meta }) => {
      if (!live) return;
      setRows(data);
      setPages(meta?.totalPages ?? 1);
    }).catch((failure: Error) => {
      if (!live) return;
      setRows([]);
      setError(failure.message);
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [load, search, page, kind, filters, revision]);
  function onSearch(query: string) {
    setSearch(query);
    setPage(1);
  }
  return { rows, page, setPage, pages, loading, error, onSearch, refresh: () => setRevision((value) => value + 1) };
}

export function Pager({ page, pages, setPage }: { page: number; pages: number; setPage: (page: number) => void }) {
  return <nav aria-label="목록 페이지" className="flex items-center gap-3 text-sm">
    <button className={input} disabled={page <= 1} onClick={() => setPage(page - 1)}>이전</button>
    <span>{page} / {pages}</span>
    <button className={input} disabled={page >= pages} onClick={() => setPage(page + 1)}>다음</button>
  </nav>;
}

export function AdminRegisteredMembers() {
  const canCreate = useAdminAction("/admin/members", "create");
  const canUpload = useAdminAction("/admin/members", "upload");
  const canReadDetails = useAdminAction("/admin/members", "detail");
  const [statuses, setStatuses] = useState<string[]>([]);
  const [methods, setMethods] = useState<string[]>([]);
  const [identityMember, setIdentityMember] = useState<string>();
  const localRegistry = useLocalRegistry();
  const filters = new URLSearchParams([
    ...statuses.map((status) => ["status", status]), ...methods.map((method) => ["method", method]),
  ]).toString();
  const listing = useListing<RegisteredMember>(membershipApi.members, undefined, filters);
  return <div className="space-y-5 text-[#20352c]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">조합원 목록</h1>
      <div className="flex flex-wrap gap-2">
        {localRegistry && canCreate && <ManualMemberRegistration onSaved={listing.refresh} />}
        {canUpload && <MemberRosterImport onSaved={listing.refresh} />}
      </div>
    </div>
    <AdminListToolbar placeholder={localRegistry ? "정확한 이름 또는 조합원 번호" : "이름 또는 조합원 번호"} onSearch={listing.onSearch}>
      <AdminCheckboxFilter label="조합원 상태" options={Object.entries(memberStatuses)} selected={statuses}
        onChange={(values) => { setStatuses(values); listing.setPage(1); }} />
      {localRegistry && <AdminCheckboxFilter label="등록 방법" options={Object.entries(registrationMethods)} selected={methods}
        onChange={(values) => { setMethods(values); listing.setPage(1); }} />}
    </AdminListToolbar>
    {listing.error && <p role="alert">{listing.error}</p>}
    {listing.loading ? <p role="status">불러오는 중…</p> : <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50"><tr>{["조합원 번호", "성명·단체명", "연락처", "상태", "출자금 잔액", "가입일", ...(localRegistry ? ["등록 방법", "보호 기록"] : [])].map((heading) => <th className="whitespace-nowrap p-3" key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>{listing.rows.map((member) => <tr className="border-t border-gray-100" key={member.id}>
          <td className="whitespace-nowrap p-3 font-mono">{member.member_no}</td><td className="p-3">{member.display_name}</td>
          <td className="whitespace-nowrap p-3">{member.phone}</td><td className="p-3">{memberStatuses[member.status]}</td>
          <td className="whitespace-nowrap p-3">{member.share_balance === null ? "—" : won(member.share_balance)}</td>
          <td className="whitespace-nowrap p-3">{member.joined_at
            ? member.joined_at.length === 10 ? member.joined_at : dateLabel(member.joined_at) : "—"}</td>
          {localRegistry && <>
            <td className="whitespace-nowrap p-3">{member.method ? registrationMethods[member.method] : "—"}</td>
            <td className="whitespace-nowrap p-3">{canReadDetails && member.member_no.startsWith("T-")
              ? <button className="text-sm font-semibold" onClick={() => setIdentityMember(member.member_no)}>기록 열기</button>
              : "—"}</td>
          </>}
        </tr>)}</tbody>
      </table>
      {!listing.rows.length && !listing.error && <p className="p-5 text-sm">등록된 조합원이 없습니다.</p>}
    </div>}
    <Pager {...listing} />
    {identityMember && <MemberIdentityPanel number={identityMember} close={() => setIdentityMember(undefined)} />}
  </div>;
}

export function AdminShareMovements() {
  const canReadDetail = useAdminAction("/admin/transactions", "detail");
  const canApprove = useAdminAction("/admin/transactions", "approve");
  const [kinds, setKinds] = useState<string[]>([]);
  const [integrityMember, setIntegrityMember] = useState<string>();
  const [correction, setCorrection] = useState<ShareMovement>();
  const [reasonForVerification, setReasonForVerification] = useState<string>();
  const [savingCorrection, setSavingCorrection] = useState(false);
  const filters = new URLSearchParams(kinds.map((kind) => ["kind", kind])).toString();
  const listing = useListing<ShareMovement>(membershipApi.shareMovements, undefined, filters);
  return <div className="space-y-5 text-[#20352c]">
    <h1 className="text-2xl font-bold">출자금 처리 원장</h1>
    <p className="text-sm text-gray-600">신청 관리에서 완료한 가입·증좌·탈퇴의 출자금 변동 기록입니다.</p>
    <AdminListToolbar placeholder="이름, 조합원 번호 또는 접수번호" onSearch={listing.onSearch}>
      <AdminCheckboxFilter label="신청 구분" options={Object.entries(membershipKinds)} selected={kinds}
        onChange={(values) => { setKinds(values); listing.setPage(1); }} />
    </AdminListToolbar>
    {listing.error && <p role="alert">{listing.error}</p>}
    {listing.loading ? <p role="status">불러오는 중…</p> : <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50"><tr>{["조합원", "신청 구분", "접수번호", "잔액 변동", "환급액", "처리일"].map((heading) => <th className="whitespace-nowrap p-3" key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>{listing.rows.map((row) => <tr className="border-t border-gray-100" key={row.event_id ?? row.receipt}>
          <td className="whitespace-nowrap p-3">{row.display_name}<span className="block font-mono text-xs text-gray-500">{row.member_no}</span>
            {canReadDetail && row.event_id && !row.event_id.startsWith("legacy-") && <button
              className="mt-1 block text-xs font-semibold text-slate-700"
              aria-label={`${row.member_no} 원장 대조`}
              onClick={() => setIntegrityMember(row.member_no)}>원장 대조</button>}
          </td>
          <td className="p-3">{membershipKinds[row.kind]}{row.adjustment ? " · 정정" : ""}</td><td className="p-3 font-mono">{row.receipt}
            {canApprove && row.event_id?.startsWith("movement-") && row.change_amount > 0 && (
              <button className="mt-1 block text-xs font-semibold text-slate-700" onClick={() => {
                setReasonForVerification(undefined);
                setCorrection(row);
              }}>가상 입금 정정</button>
            )}
          </td>
          <td className="whitespace-nowrap p-3">{row.change_amount > 0 && "+"}{won(row.change_amount)}</td>
          <td className="whitespace-nowrap p-3">{row.kind === "withdraw" ? won(row.refunded_amount) : "—"}</td>
          <td className="whitespace-nowrap p-3">{dateLabel(row.created_at)}</td>
        </tr>)}</tbody>
      </table>
      {!listing.rows.length && !listing.error && <p className="p-5 text-sm">완료된 출자금 처리 내역이 없습니다.</p>}
    </div>}
    <Pager {...listing} />
    <Sheet open={Boolean(integrityMember)} onOpenChange={(open) => { if (!open) setIntegrityMember(undefined); }}>
      <SheetContent side="right" closeLabel="닫기" className="w-full bg-white sm:max-w-md">
        <SheetHeader>
          <SheetTitle>출자금 원장 대조</SheetTitle>
          <SheetDescription>{integrityMember}</SheetDescription>
        </SheetHeader>
        {integrityMember && <LedgerIntegrityDetails key={integrityMember} number={integrityMember} />}
      </SheetContent>
    </Sheet>
    <Sheet open={Boolean(correction)} onOpenChange={(open) => { if (!open && !savingCorrection) setCorrection(undefined); }}>
      <SheetContent side="right" closeLabel="닫기" className="w-full bg-white sm:max-w-md">
        <SheetHeader>
          <SheetTitle>가상 입금 정정</SheetTitle>
          <SheetDescription>{correction?.receipt} · {correction && won(correction.change_amount)}</SheetDescription>
        </SheetHeader>
        {correction && <form className="space-y-4 px-4" onSubmit={(event) => {
          event.preventDefault();
          if (savingCorrection) return;
          const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
          setReasonForVerification(reason);
        }}>
          <label className="grid gap-2 text-sm font-semibold">정정 사유
            <textarea className={input} name="reason" minLength={3} maxLength={250} required />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" required />원거래를 확인했고 정정 거래를 추가합니다.
          </label>
          <button className={button} disabled={savingCorrection}>정정 거래 저장</button>
        </form>}
        {correction && reasonForVerification !== undefined && <AdminReverifyDialog purpose="finance"
          onClose={() => setReasonForVerification(undefined)} onVerified={async (proof) => {
            setSavingCorrection(true);
            try {
              await membershipApi.reverseDeposit(correction.receipt, reasonForVerification, proof);
              setCorrection(undefined);
              listing.refresh();
            } finally {
              setSavingCorrection(false);
            }
          }} />}
      </SheetContent>
    </Sheet>
  </div>;
}

function LedgerIntegrityDetails({ number }: { number: string }) {
  const [report, setReport] = useState<LedgerIntegrity>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    membershipApi.ledgerIntegrity(number)
      .then(({ data }) => { if (active) setReport(data); })
      .catch((failure) => { if (active) setError(failure instanceof Error ? failure.message : "원장을 대조할 수 없습니다."); });
    return () => { active = false; };
  }, [number]);
  if (error) return <p role="alert" className="px-4 text-sm text-red-800">{error}</p>;
  if (!report) return <p role="status" className="px-4 text-sm">원장과 은행 거래를 대조하는 중입니다…</p>;
  const state = { consistent: "잔액과 은행 증빙 일치", review: "추가 검토 필요", unposted: "확정 내역 없음" };
  return <section className="space-y-4 px-4 text-sm">
    <p className="font-semibold">{state[report.state]}</p>
    <dl className="grid grid-cols-2 gap-3 border-t pt-4">
      <dt>원장 계산 잔액</dt><dd>{report.ledger_balance === null ? "미확정" : won(report.ledger_balance)}</dd>
      <dt>저장된 잔액</dt><dd>{report.account_balance === null ? "미확정" : won(report.account_balance)}</dd>
      <dt>원장 처리</dt><dd>{report.movements}건</dd>
      <dt>정정</dt><dd>{report.reversals}건</dd>
      <dt>증빙 불일치</dt><dd>{report.evidence_mismatches}건</dd>
    </dl>
  </section>;
}

export const AdminJoinApplications = () => <AdminMembershipApplications kind="join" />;
export const AdminIncreaseApplications = () => <AdminMembershipApplications kind="increase" />;
export const AdminWithdrawalApplications = () => <AdminMembershipApplications kind="withdraw" />;

const applicationMenus = { join: "/admin/applications", increase: "/admin/increases", withdraw: "/admin/withdrawals" } as const;

export function AdminMembershipApplications({ kind }: { kind: MembershipKind }) {
  const canReadDetails = useAdminAction(applicationMenus[kind], "detail");
  const titles = { join: "가입 신청", increase: "증좌 요청", withdraw: "탈퇴 신청" };
  const statuses = kind === "withdraw"
    ? ["received", "under_review", "approved", "completed", "rejected"]
    : ["received", "awaiting_payment", "payment_confirmed", "completed", "rejected"];
  const [query] = useSearchParams();
  const [selected, setSelected] = useState(() => query.getAll("status").filter((status) => statuses.includes(status)));
  const [receipt, setReceipt] = useState("");
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const filters = new URLSearchParams(selected.map((status) => ["status", status])).toString();
  const listing = useListing<MembershipApplicationListItem>(membershipApi.applications, kind, filters);
  return <div className="space-y-5 text-[#20352c]">
    <h1 ref={listHeading} tabIndex={-1} className="text-2xl font-bold">{titles[kind]}</h1>
    <AdminListToolbar placeholder="신청인 또는 접수번호" onSearch={listing.onSearch}>
      <AdminCheckboxFilter label="처리 상태" options={statuses.map((key) => [key, membershipStatuses[key]])}
        selected={selected} onChange={(values) => { setSelected(values); listing.setPage(1); }} />
    </AdminListToolbar>
    {listing.error && <p role="alert">{listing.error}</p>}
    <section aria-label="접수 목록" className="w-full overflow-hidden rounded-xl border border-gray-200 bg-white">
      {listing.loading ? <p role="status" className="p-5 text-sm">신청을 불러오는 중…</p> : <>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-[#F8F9FA] text-xs text-gray-600">
            <tr>
              <th scope="col" className="px-4 py-3">신청인</th>
              <th scope="col" className="hidden px-4 py-3 md:table-cell">신청 구분</th>
              <th scope="col" className="hidden px-4 py-3 md:table-cell">접수번호</th>
              <th scope="col" className="hidden px-4 py-3 lg:table-cell">접수일</th>
              <th scope="col" className="hidden px-4 py-3 md:table-cell">처리 상태</th>
              <th scope="col" className="w-12 px-3 py-3 text-right"><span className="sr-only">상세</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {listing.rows.map((row) => <tr
              key={row.receipt}
              className="cursor-pointer hover:bg-[#f5f8f6] focus-within:bg-[#f5f8f6]"
              onClick={(event) => {
                if (!canReadDetails) return;
                detailTrigger.current = event.currentTarget.querySelector("button");
                setReceipt(row.receipt);
              }}
            >
              <td className="break-words px-4 py-3 font-semibold">
                {row.applicant_name}
                <span className="mt-1 block text-xs font-normal text-gray-600 md:hidden">
                  {membershipKinds[row.kind]} · {membershipStatuses[row.status]} · {dateLabel(row.created_at)}
                </span>
                <span className="mt-1 block break-all font-mono text-xs font-normal text-gray-600 md:hidden">{row.receipt}</span>
              </td>
              <td className="hidden px-4 py-3 md:table-cell">{membershipKinds[row.kind]}</td>
              <td className="hidden px-4 py-3 font-mono md:table-cell">{row.receipt}</td>
              <td className="hidden px-4 py-3 lg:table-cell">{dateLabel(row.created_at)}</td>
              <td className="hidden px-4 py-3 md:table-cell">
                <span className="inline-block rounded-full bg-[#eef5f0] px-2.5 py-1 text-xs font-semibold text-[#366553]">{membershipStatuses[row.status]}</span>
              </td>
              <td className="px-3 py-2 text-right">
                {canReadDetails && <button type="button" aria-haspopup="dialog" aria-label={`${row.applicant_name} ${row.receipt} 신청 상세`} className="inline-grid size-10 place-items-center rounded-lg text-[#366553] hover:bg-[#e8f0ea] focus-visible:outline-2">
                  <ChevronRight size={17} aria-hidden="true" />
                </button>}
              </td>
            </tr>)}
          </tbody>
        </table>
        {!listing.rows.length && !listing.error && <p className="p-5 text-sm">접수된 신청이 없습니다.</p>}
      </>}
      <div className="border-t border-gray-100 px-4 py-3"><Pager {...listing} /></div>
    </section>
    <Sheet open={Boolean(receipt)} onOpenChange={(open) => { if (!open) setReceipt(""); }}>
      <SheetContent
        side="right"
        closeLabel="신청 상세 닫기"
        className="w-full gap-0 bg-white sm:max-w-[min(100%,42rem)] motion-reduce:animate-none"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = detailTrigger.current?.isConnected ? detailTrigger.current : listHeading.current;
          target?.focus({ preventScroll: true });
        }}
      >
        <SheetHeader className="shrink-0 border-b border-gray-200 py-4 pl-5 pr-12 sm:pl-6">
          <SheetTitle className="text-lg font-bold">신청 상세</SheetTitle>
          <SheetDescription className="font-mono text-xs">{receipt}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {receipt && <ApplicationDetail key={receipt} receipt={receipt} onSaved={listing.refresh} />}
        </div>
      </SheetContent>
    </Sheet>
  </div>;
}

export function ApplicationDetail({ receipt, onSaved }: { receipt: string; onSaved: () => void }) {
  const localRegistry = useLocalRegistry();
  const [registrationReview, setRegistrationReview] = useState<RegistrationReview>();
  const [confirmedNewMember, setConfirmedNewMember] = useState(false);
  const [application, setApplication] = useState<MembershipApplicationDetail | null>(null);
  const requestedMenu = application ? applicationMenus[application.kind] : "/admin/applications";
  const canApprove = useAdminAction(requestedMenu, "approve");
  const canSettle = useAdminAction("/admin/contributions", "approve");
  const canUpdate = useAdminAction(requestedMenu, "update");
  const [reauthAction, setReauthAction] = useState<(proof: string) => Promise<void>>();
  const [next, setNext] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [memberNo, setMemberNo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    membershipApi.detail(receipt).then(({ data }) => { if (live) setApplication(data); })
      .catch((failure: Error) => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [receipt]);
  if (!application) return error ? <p role="alert">{error}</p> : <p role="status">신청 상세를 불러오는 중…</p>;
  const current = application;
  const permittedActions = current.actions.filter((action) => {
    if (["approved", "completed", "payment_confirmed"].includes(action)) return canApprove && canSettle;
    return action === "rejected" ? canApprove : canUpdate;
  });
  const reviewingJoin = localRegistry && current.kind === "join" && next === "completed";
  const submittedMemberNo = typeof current.details.member_no === "string" ? current.details.member_no : "";
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (reviewingJoin && (!registrationReview || registrationReview.blocked || (registrationReview.total && !confirmedNewMember))) return;
    if (next === "completed" && !window.confirm("실제 업무 처리를 확인했습니다. 이 신청을 완료할까요?")) return;
    setBusy(true);
    setError("");
    const payload = {
        status: next, expected_status: current.status, note,
        ...(reviewingJoin && confirmedNewMember ? { registration_review: registrationReview?.review } : {}),
        approved_amount: next === "approved" ? Number(amount) : null,
        ...(current.kind === "withdraw" && !current.member && memberNo.trim() ? { member_no: memberNo } : {}),
    };
    async function persist(proof?: string) {
      const { data } = await membershipApi.transition(receipt, payload, proof);
      setApplication(data);
      setNext("");
      setNote("");
      setAmount("");
      setMemberNo("");
      onSaved();
    }
    try {
      await persist();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 428) {
        setReauthAction(() => persist);
        return;
      }
      if (reviewingJoin) {
        setRegistrationReview(undefined);
        setConfirmedNewMember(false);
      }
      setError(failure instanceof Error ? failure.message : "처리 상태를 저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }
  return <section aria-label="신청 정보와 처리" className="space-y-5">
    {reauthAction && <AdminReverifyDialog purpose="finance" onClose={() => setReauthAction(undefined)} onVerified={reauthAction} />}
    <div><h3 className="text-lg font-bold">{membershipKinds[current.kind]}</h3><p className="mt-1 text-sm">{membershipStatuses[current.status]}</p></div>
    {current.member && <p className="rounded-lg bg-[#eff5f1] p-3 text-sm">조합원 {current.member.member_no} · 출자금 잔액 {current.member.share_balance === null ? "—" : won(current.member.share_balance)}</p>}
    <dl className="grid grid-cols-2 gap-3 text-sm">
      {Object.entries(labels).filter(([key]) => {
        const value = current.details[key];
        return value !== null && value !== "" && value !== undefined && (key !== "optional_contact" || current.kind === "join");
      }).map(([key, label]) => <div className="min-w-0" key={key}><dt className="font-semibold text-gray-600">
        {key === "reason" && current.details.withdrawal_reasons ? "기타 탈퇴 사유" : label}
      </dt><dd className="break-words">{fieldValue(key, current.details[key])}</dd></div>)}
      <div><dt className="font-semibold text-gray-600">동의 버전</dt><dd>{current.consent_version}</dd></div>
      {current.approved_amount !== null && <div><dt className="font-semibold text-gray-600">{current.kind === "withdraw" ? "확정 환급액" : "확인된 입금액"}</dt><dd>{won(current.approved_amount)}</dd></div>}
    </dl>
    {typeof current.details.signature_path === "string" && current.details.signature_path && <figure className="max-w-[420px] text-sm">
      <figcaption className="mb-2 font-semibold text-gray-600">손글씨 서명</figcaption>
      <svg className="block w-full rounded-lg border border-gray-200 bg-white" viewBox="0 0 420 140" role="img" aria-label="제출된 손글씨 서명">
        <path d={current.details.signature_path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </figure>}
    {permittedActions.length > 0 && <form onSubmit={save} className="space-y-3 border-y border-gray-200 py-4">
      <label className="grid gap-1 text-sm font-semibold">처리 단계<select className={input} required value={next} onChange={(event) => {
        const status = event.target.value;
        setNext(status);
        setAmount(status === "approved" && current.details.refund_mode === "donate" ? "0"
          : status === "approved" && current.details.refund_mode === "full" && current.member
            ? String(current.member.share_balance) : "");
      }}>
        <option value="">선택</option>{permittedActions.map((key) => <option key={key} value={key}>{membershipStatuses[key]}</option>)}
      </select></label>
      {current.kind === "withdraw" && !current.member && (next === "under_review" || next === "approved") &&
        <label className="grid gap-1 text-sm font-semibold">명부에서 확인한 조합원 연번
          <input className={input} value={memberNo} maxLength={30} placeholder={submittedMemberNo || "조합원 목록에서 확인한 연번"} required={next === "approved" && !submittedMemberNo}
            onChange={(event) => setMemberNo(event.target.value)} />
          <span className="font-normal text-gray-600">입력한 연번의 이름과 등록 연락처가 신청 내용과 일치해야 연결됩니다.</span>
        </label>}
      {next === "approved" && <label className="grid gap-1 text-sm font-semibold">확정 환급액 (원)
        <input className={input} type="number" required min={0} step={1} max={100000000} value={amount}
          onChange={(event) => setAmount(event.target.value)} />
        <span className="font-normal text-gray-600">
          {current.details.refund_mode === "full" ? "전액 환급은 명부의 실제 출자금 잔액을 입력해 주세요."
            : current.details.refund_mode === "donate" ? "전액 후원의 환급액은 0원입니다."
              : "일부 환급은 신청액 이내에서 실제 잔액보다 적은 금액을 입력해 주세요."}
        </span>
      </label>}
      <label className="grid gap-1 text-sm font-semibold">처리 근거·메모
        <textarea className={input} maxLength={500} required={["approved","payment_confirmed","completed","rejected"].includes(next)} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      {reviewingJoin && <div className="space-y-2">
        <button type="button" className={input} disabled={busy} onClick={async () => {
          setBusy(true);
          setError("");
          setRegistrationReview(undefined);
          setConfirmedNewMember(false);
          try {
            setRegistrationReview((await membershipApi.reviewRegistration(receipt)).data);
          } catch (failure) {
            setError(failure instanceof Error ? failure.message : "중복 검토 결과를 불러오지 못했습니다.");
          } finally {
            setBusy(false);
          }
        }}>조합원 중복 검토</button>
        {registrationReview && <RegistrationCandidates review={registrationReview} />}
        {registrationReview && registrationReview.total > 0 && !registrationReview.blocked &&
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmedNewMember}
            onChange={(event) => setConfirmedNewMember(event.target.checked)} />별개의 조합원임을 확인했습니다.</label>}
      </div>}
      <button className={button} disabled={busy || !next || (reviewingJoin && (!registrationReview || registrationReview.blocked || Boolean(registrationReview.total && !confirmedNewMember)))}>{busy ? "저장 중…" : "처리 상태 저장"}</button>
    </form>}
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    <div><h3 className="text-sm font-bold">처리 이력</h3>
      <ol className="mt-2 space-y-2 text-sm">
        <li>{dateLabel(current.created_at)} · 접수 완료</li>
        {current.history.map((entry, index) => <li className="break-words" key={index}>{dateLabel(entry.created_at)} · {membershipStatuses[entry.status]}{entry.note && ` · ${entry.note}`}</li>)}
      </ol>
    </div>
  </section>;
}
