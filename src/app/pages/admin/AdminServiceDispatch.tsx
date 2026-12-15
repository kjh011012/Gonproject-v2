import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { CalendarCheck, ChevronRight, Clipboard, Plus } from "lucide-react";
import { AdminListToolbar } from "../../components/admin/AdminListToolbar";
import { ServiceDepartmentSelect } from "../../components/admin/ServiceDepartmentSelect";
import { AdminModal } from "../../components/admin/AdminModal";
import { useAdminAction } from "../../components/layouts/AdminLayout";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import { adminApi } from "../../lib/api/admin";
import {
  seoulTime, serviceCategories, serviceRequest, workStatuses,
  type Candidate, type Delivery, type Dispatch, type ServiceCategory, type ServiceRow,
} from "../../lib/api/serviceDispatch";
import { Pager } from "./AdminMembership";

const field = "min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#1F6B78] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const workflow = [
  ["", "전체"], ["received", "접수"], ["awaiting_acceptance", "수락 대기"], ["waiting_schedule", "재배정·일정 대기"],
  ["scheduled", "일정 확정"], ["in_progress", "진행 중"], ["completed", "완료"],
];
const deliveryStatuses: Record<string, string> = {
  link: "메시지 수동 전달", pending: "발송 접수 확인 중", accepted: "문자 발송 요청 접수",
  failed: "문자 발송 실패", unknown: "문자 발송 결과 미확인",
};

export function AdminServiceDispatch() {
  const { category = "" } = useParams();
  if (!Object.hasOwn(serviceCategories, category)) return <Navigate to="/admin/services" replace />;
  return <CategoryBoard key={category} category={category as ServiceCategory} />;
}

function CategoryBoard({ category }: { category: ServiceCategory }) {
  const { pathname } = useLocation();
  const canCreate = useAdminAction(pathname, "create");
  const canReadDetail = useAdminAction(pathname, "detail");
  const [rows, setRows] = useState<ServiceRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useSearchParams();
  const requestedId = query.get("request");
  const selected = requestedId && /^[1-9][0-9]{0,9}$/.test(requestedId) ? Number(requestedId) : null;
  function select(id: number | null) {
    setQuery(id === null ? {} : { request: String(id) }, { replace: true });
  }
  const [opening, setOpening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [entryError, setEntryError] = useState("");
  const label = serviceCategories[category];
  const refresh = () => setRevision((value) => value + 1);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    adminApi.serviceRequests({ category: category.replaceAll("-", "_"), search, page, status: status || undefined })
      .then(({ data, meta }) => {
      if (current) { setRows(data); setPages(meta?.totalPages ?? 1); }
    }).catch((failure: Error) => { if (current) { setError(failure.message); setRows([]); } })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [category, search, status, page, revision]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setEntryError("");
    setBusy(true);
    try {
      const response = await serviceRequest<{ id: number }>("/admin/services", {
        ...data, category: category.replaceAll("-", "_"), requested_date: data.requested_date || null,
        requested_time_slot: data.requested_time_slot || null, region: data.region || null,
        department_id: Number(data.department_id) || null,
      });
      setPage(1);
      setStatus("");
      refresh();
      setOpening(false);
      select(response.data.id);
    } catch (failure) {
      setEntryError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-4 text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{label} 운영</h1>
      {canCreate && <button type="button" className={button} onClick={() => { setEntryError(""); setOpening(true); }}><Plus size={16} aria-hidden="true" /> 신청 등록</button>}
    </header>
    <AdminListToolbar placeholder="신청자 이름, 연락처 또는 접수번호" onSearch={(value) => { setSearch(value); setPage(1); }}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="진행 상태">
        {workflow.map(([key, title]) => <button key={key} type="button" aria-pressed={key === status}
          className={`rounded-lg border px-3 py-2 text-xs ${key === status ? "border-sky-300 bg-sky-50 font-semibold text-sky-900" : "border-slate-200 bg-white text-slate-600"}`}
          onClick={() => { setStatus(key); setPage(1); }}>{title}</button>)}
      </div>
    </AdminListToolbar>

    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-slate-50"><tr>{["신청자", "접수번호", "희망일", "배정 일정", "상태", ""].map((title) =>
          <th scope="col" className="whitespace-nowrap px-4 py-3" key={title}>{title}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {!loading && rows.map((row) => <tr key={row.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-semibold">{row.applicantName}</td>
            <td className="px-4 py-3 font-mono text-xs">{row.requestNo}</td>
            <td className="px-4 py-3">{row.requestedDate ?? "—"}</td>
            <td className="whitespace-nowrap px-4 py-3">{seoulTime(row.scheduledStart)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-[#1F6B78]">{workStatuses[row.status] ?? row.status}</td>
            <td className="px-4 py-3 text-right">{canReadDetail && <button type="button" className={`${field} inline-flex items-center gap-1`}
              aria-label={`${row.applicantName} 신청 상세`} onClick={() => select(row.id)}>상세 <ChevronRight size={14} aria-hidden="true" /></button>}</td>
          </tr>)}
        </tbody>
      </table>
      {loading && <p role="status" className="p-4 text-sm">신청을 불러오는 중…</p>}
      {!loading && !error && !rows.length && <p className="p-4 text-sm text-slate-600">해당 조건의 신청이 없습니다.</p>}
    </div>
    <Pager page={page} pages={pages} setPage={setPage} />

    <AdminModal open={opening} title={`${label} 신청 등록`} keyboardDialog onClose={() => { if (!busy) setOpening(false); }}>
      <form className="space-y-3" onSubmit={create}>
        <ServiceDepartmentSelect />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">신청자 이름<input name="applicant_name" className={field} required maxLength={100} /></label>
          <label className="grid gap-1 text-sm">연락처<input name="applicant_phone" type="tel" className={field} required maxLength={20} /></label>
          <label className="grid gap-1 text-sm">희망 날짜<input name="requested_date" type="date" className={field} /></label>
          <label className="grid gap-1 text-sm">희망 시간대<input name="requested_time_slot" className={field} maxLength={100} /></label>
        </div>
        <label className="grid gap-1 text-sm">지역<input name="region" className={field} maxLength={100} /></label>
        <label className="grid gap-1 text-sm">접수 메모<textarea name="customer_note" className={field} rows={3} maxLength={500} /></label>
        {entryError && <p role="alert" className="text-sm text-red-700">{entryError}</p>}
        <button disabled={busy} className={button}>{busy ? "등록 중…" : "신청 접수"}</button>
      </form>
    </AdminModal>

    <Sheet open={canReadDetail && selected !== null} onOpenChange={(open) => { if (!open) select(null); }}>
      <SheetContent side="right" closeLabel="신청 상세 닫기" className="w-full min-w-0 gap-0 bg-white sm:max-w-[min(100%,40rem)]">
        <SheetHeader className="shrink-0 border-b px-5 py-4">
          <SheetTitle>{label} 신청 상세</SheetTitle><SheetDescription>신청 확인과 담당자 배정</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {selected !== null && <DispatchDetail key={selected} id={selected} refresh={refresh} />}
        </div>
      </SheetContent>
    </Sheet>
  </div>;
}

function DispatchDetail({ id, refresh }: { id: number; refresh: () => void }) {
  const { pathname } = useLocation();
  const canApprove = useAdminAction(pathname, "approve");
  const canUpdate = useAdminAction(pathname, "update");
  const [row, setRow] = useState<ServiceRow | null>(null);
  const [history, setHistory] = useState<Dispatch[]>([]);
  const [smsAvailable, setSmsAvailable] = useState(false);
  const [myAssignment, setMyAssignment] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [people, setPeople] = useState<Candidate[] | null>(null);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<"link" | "sms">("link");
  const [message, setMessage] = useState<Delivery | null>(null);
  const [notice, setNotice] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [finished, setFinished] = useState(false);
  const prefix = `/admin/services/${id}`;
  const latest = history[0];
  const picked = people?.find((person) => person.id === staffId);

  useEffect(() => {
    let current = true;
    Promise.all([
      serviceRequest<ServiceRow>(prefix),
      serviceRequest<{ dispatches: Dispatch[]; smsAvailable: boolean; myAssignment: boolean }>(`${prefix}/dispatch`),
    ]).then(([detail, dispatches]) => {
      if (!current) return;
      setRow(detail.data);
      setHistory(dispatches.data.dispatches);
      setSmsAvailable(dispatches.data.smsAvailable);
      setMyAssignment(dispatches.data.myAssignment);
    }).catch((failure: Error) => { if (current) setError(failure.message); });
    return () => { current = false; };
  }, [prefix, reload]);

  function resetCandidates() {
    setPeople(null);
    setStaffId(null);
    setDelivery("link");
  }

  function schedule() {
    if (!start || !end) throw new Error("시작과 종료를 입력해 주세요.");
    return { start_at: `${start}:00+09:00`, end_at: `${end}:00+09:00` };
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    resetCandidates();
    try {
      const { data } = await serviceRequest<Candidate[]>(`${prefix}/availability`, schedule());
      setPeople(data);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await serviceRequest<Delivery>(`${prefix}/dispatch`, { ...schedule(), staff_id: staffId, delivery });
      setMessage(data);
      resetCandidates();
      setReload((value) => value + 1);
      refresh();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function retract() {
    if (!latest) return;
    setBusy(true);
    setError("");
    try {
      await serviceRequest(`${prefix}/dispatch/${latest.id}/revoke`, {});
      setMessage(null);
      setRevoke(false);
      setReload((value) => value + 1);
      refresh();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function renewLink() {
    if (!latest) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await serviceRequest<Delivery>(`${prefix}/dispatch/${latest.id}/renew-link`, {});
      setMessage(data);
      setNotice("새 링크를 만들었습니다. 이전 링크는 사용할 수 없습니다.");
      setReload((value) => value + 1);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function advance(action: "start" | "complete") {
    setError("");
    setBusy(true);
    try {
      await serviceRequest(`${prefix}/work`, { action });
      if (action === "complete") {
        setRow(null);
        setHistory([]);
        setFinished(true);
        refresh();
        return;
      }
      setRow((previous) => previous && { ...previous, status: "in_progress" });
      setHistory((previous) => previous.map((entry, index) => index === 0
        ? { ...entry, status: "in_progress" } : entry));
      setNotice("서비스 시작을 기록했습니다.");
      refresh();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (finished) return <p role="status" className="text-sm font-semibold">서비스 완료를 기록했습니다.</p>;
  if (!row) return error ? <p role="alert" className="text-sm text-red-700">{error}</p> : <p role="status" className="text-sm">신청 상세를 불러오는 중…</p>;
  const canAssign = canApprove && !myAssignment && (["received", "needs_info", "waiting_schedule"].includes(row.status)
    || (row.status === "awaiting_acceptance" && latest?.status === "expired"));
  const canRevoke = canApprove && !myAssignment && latest && (latest.status === "pending" || latest.status === "accepted");
  return <div className="space-y-5">
    <div className="flex items-start justify-between gap-3">
      <div><h3 className="text-lg font-semibold">{row.applicantName}</h3><p className="font-mono text-xs text-slate-600">{row.requestNo}</p></div>
      <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-sm text-sky-900">{latest?.status === "expired" ? "배정 만료" : workStatuses[row.status]}</span>
    </div>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      {[
        ["연락처", row.applicantPhone], ["지역", row.region], ["희망 날짜", row.requestedDate],
        ["희망 시간대", row.requestedTimeSlot], ["확정·제안 일정", row.scheduledStart ? `${seoulTime(row.scheduledStart)} ~ ${seoulTime(row.scheduledEnd)}` : null],
        ["접수 메모", row.customerNote],
      ].map(([label, value]) => <div key={label} className={label === "접수 메모" ? "col-span-2" : ""}>
        <dt className="text-xs text-slate-600">{label}</dt><dd className="mt-1 break-words">{value || "—"}</dd>
      </div>)}
    </dl>
    {canUpdate && myAssignment && (latest?.status === "accepted" || latest?.status === "in_progress") &&
      <button type="button" className={button} disabled={busy}
        onClick={() => void advance(latest.status === "accepted" ? "start" : "complete")}>
        {latest.status === "accepted" ? "서비스 시작" : "서비스 완료"}
      </button>}
    {canAssign && <section className="space-y-3 border-t border-slate-200 pt-4">
      <h3 className="font-semibold">담당자 배정</h3>
      <form onSubmit={lookup} className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">시작 (한국시간)<input type="datetime-local" required className={field} value={start}
            onChange={(event) => { setStart(event.target.value); resetCandidates(); }} /></label>
          <label className="grid gap-1 text-sm">종료 (한국시간)<input type="datetime-local" required className={field} value={end}
            onChange={(event) => { setEnd(event.target.value); resetCandidates(); }} /></label>
        </div>
        <button className={field} disabled={busy}>배정 가능 담당자 확인</button>
      </form>
      {people && <>
        {!people.length ? <p className="text-sm text-slate-600">이 서비스 유형에 등록된 담당자가 없습니다.</p>
          : <fieldset className="divide-y rounded-lg border border-slate-200">
            <legend className="sr-only">담당자 후보</legend>
            {people.map((person) => <label key={person.id} className="flex items-center gap-2 px-3 py-2.5 text-sm">
              <input type="radio" name="assignee" disabled={!person.available} checked={staffId === person.id}
                onChange={() => { setStaffId(person.id); setDelivery("link"); }} />
              <span className="font-semibold">{person.name}{person.phoneLast4 ? ` · 끝번호 ${person.phoneLast4}` : ""}</span>
              <span className="ml-auto text-xs text-slate-600">{person.reason ?? "배정 가능"}</span>
            </label>)}
          </fieldset>}
        {picked && <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm">전달 방식<select className={field} value={delivery}
            onChange={(event) => setDelivery(event.target.value as "link" | "sms")}>
            <option value="link">메시지 복사로 전달</option>
            <option value="sms" disabled={!smsAvailable || !picked.canText}>업무용 휴대전화로 문자 발송</option>
          </select></label>
          <button type="button" className={button} disabled={busy} onClick={() => void send()}>
            {delivery === "sms" ? "배정 요청 · 문자 발송" : "배정 요청 · 메시지 만들기"}
          </button>
        </div>}
      </>}
    </section>}
    {message && <section className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h3 className="text-sm font-semibold">{deliveryStatuses[message.delivery]}</h3>
      <textarea className={`${field} w-full`} aria-label="자동 작성된 배정 메시지" readOnly rows={4} value={message.message} />
      <button type="button" className={`${field} inline-flex items-center gap-2`} onClick={async () => {
        try {
          await navigator.clipboard.writeText(message.message);
          setNotice("배정 메시지를 복사했습니다.");
        } catch {
          setNotice("메시지 내용을 선택해 직접 복사해 주세요.");
        }
      }}><Clipboard size={15} aria-hidden="true" /> 메시지 복사</button>
    </section>}
    {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <section className="space-y-2 border-t border-slate-200 pt-4">
      <h3 className="flex items-center gap-2 font-semibold"><CalendarCheck size={17} aria-hidden="true" /> 배정 이력</h3>
      {!history.length && <p className="text-sm text-slate-600">아직 보낸 배정 요청이 없습니다.</p>}
      <ul className="divide-y divide-slate-100">
        {history.map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
          <span>{entry.staffName} · {workStatuses[entry.status]}<span className="ml-2 text-xs text-slate-500">{deliveryStatuses[entry.delivery]}</span></span>
          <span className="text-xs text-slate-500">{seoulTime(entry.updatedAt)}</span>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={field} onClick={() => { setError(""); setReload((value) => value + 1); refresh(); }}>응답 새로고침</button>
        {canRevoke && <button type="button" className={field} onClick={() => setRevoke(true)}>배정 회수</button>}
        {canApprove && latest?.canRenew && <button type="button" className={field} disabled={busy} onClick={() => void renewLink()}>담당자 링크 재발급</button>}
      </div>
      {revoke && <div className="space-y-2 rounded-lg border border-slate-200 p-3 text-sm">
        <p>배정 링크를 회수하고 신청을 재배정 대기로 돌립니다.</p>
        <div className="flex gap-2">
          <button type="button" className={field} onClick={() => setRevoke(false)}>취소</button>
          <button type="button" className={button} disabled={busy} onClick={() => void retract()}>회수 확인</button>
        </div>
      </div>}
    </section>
  </div>;
}
