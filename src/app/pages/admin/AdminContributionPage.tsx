import { useEffect, useState, type FormEvent } from "react";
import { AdminCheckboxFilter, AdminListToolbar } from "../../components/admin/AdminListToolbar";
import { AdminReverifyDialog } from "../../components/admin/AdminReverifyDialog";
import { useAdminAction } from "../../components/layouts/AdminLayout";
import { ApiError } from "../../lib/api/client";
import { useSearchParams } from "react-router";
import { FileUp } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import {
  dateLabel, membershipKinds, membershipOperations, membershipStatuses, won,
  type BankTransfer, type ContributionApplication, type ContributionCategory,
} from "../../lib/api/membership";
import { ApplicationDetail, Pager } from "./AdminMembership";

const button = "min-h-10 rounded-lg bg-[#204d40] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const input = "min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50";
const categories = [
  ["join", "가입 납부"], ["increase", "증좌 납부"], ["full", "전액 환급"],
  ["partial", "일부·지정액 환급"], ["donate", "전액 후원"],
] as const;
const template = "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF거래일자,거래자명,입금액,출금액,거래고유번호\r\n");

export function AdminContributionPage() {
  const [query] = useSearchParams();
  const [view, setView] = useState<"applications" | "transfers">(query.get("view") === "transfers" ? "transfers" : "applications");
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((value) => value + 1);
  return <div className="space-y-5 text-[#20352c]">
    <header>
      <h1 className="text-2xl font-bold">출자금 관리</h1>
      <p className="mt-2 text-sm text-gray-600">납부·환급 신청을 확인하고 은행 거래내역과 대조합니다.</p>
    </header>
    <div className="flex flex-wrap gap-2" role="group" aria-label="출자금 관리 화면">
      <button aria-pressed={view === "applications"} className={view === "applications" ? button : input}
        onClick={() => setView("applications")}>납부·환급 신청</button>
      <button aria-pressed={view === "transfers"} className={view === "transfers" ? button : input}
        onClick={() => setView("transfers")}>은행 거래 대조</button>
    </div>
    {view === "applications" ? <ContributionQueue revision={revision} refresh={refresh} /> : <BankReconciliation />}
  </div>;
}

function ContributionQueue({ revision, refresh }: { revision: number; refresh: () => void }) {
  const joinDetail = useAdminAction("/admin/applications", "detail");
  const increaseDetail = useAdminAction("/admin/increases", "detail");
  const withdrawDetail = useAdminAction("/admin/withdrawals", "detail");
  const [category, setCategory] = useState<ContributionCategory>("join");
  const [statuses, setStatuses] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<ContributionApplication[]>([]);
  const [pages, setPages] = useState<number[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const before = pages.at(-1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ category, q: search });
    if (before) query.set("before", String(before));
    for (const status of statuses) query.append("status", status);
    membershipOperations.financeApplications(query).then(({ data }) => {
      if (active) { setRows(data.rows); setNext(data.before); }
    }).catch((failure: Error) => {
      if (active) { setError(failure.message); setRows([]); setNext(null); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, before, statuses, search, revision]);
  return <>
    <div className="flex flex-wrap gap-2" role="group" aria-label="출자금 신청 분류">
      {categories.map(([key, label]) => <button key={key} aria-pressed={key === category}
        className={key === category ? button : input}
        onClick={() => { setCategory(key); setStatuses([]); setPages([]); }}>{label}</button>)}
    </div>
    <AdminListToolbar placeholder="신청인 또는 접수번호" onSearch={(query) => { setSearch(query); setPages([]); }}>
      <AdminCheckboxFilter label="출자금 신청 상태" selected={statuses}
        options={(category === "join" || category === "increase"
          ? ["received", "awaiting_payment", "payment_confirmed", "completed", "rejected"]
          : ["received", "under_review", "approved", "completed", "rejected"]).map((key) => [key, membershipStatuses[key]])}
        onChange={(values) => { setStatuses(values); setPages([]); }} />
    </AdminListToolbar>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50">
          <tr>{["신청인", "접수번호", "접수일", "처리 상태", "신청액", "확인·확정액"].map((label) =>
            <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr>
        </thead>
        <tbody className="divide-y">{!loading && rows.map((row) => <tr key={row.receipt}>
          <td className="p-3">{(category === "join" ? joinDetail : category === "increase" ? increaseDetail : withdrawDetail)
            ? <button className="font-semibold text-[#204d40] hover:underline" onClick={() => setReceipt(row.receipt)}>{row.applicant_name}</button>
            : row.applicant_name}</td>
          <td className="p-3 font-mono">{row.receipt}</td><td className="whitespace-nowrap p-3">{dateLabel(row.created_at)}</td>
          <td className="p-3">{membershipStatuses[row.status]}</td>
          <td className="whitespace-nowrap p-3">{row.requested_refund !== null || row.requested_amount !== null
            ? won(row.requested_refund ?? row.requested_amount ?? 0) : "—"}</td>
          <td className="whitespace-nowrap p-3">{row.allocated !== undefined ? <>
            <span>{won(row.allocated)} 배분</span>
            {!!row.shortfall && <span className="mt-1 block text-xs text-amber-800">미확인 {won(row.shortfall)}</span>}
          </> : row.approved_amount === null ? "—" : won(row.approved_amount)}</td>
        </tr>)}</tbody>
      </table>
      {loading && <p role="status" className="p-4 text-sm">불러오는 중…</p>}
      {!loading && !error && !rows.length && <p className="p-4 text-sm">이 목록에 표시할 신청이 없습니다.</p>}
    </div>
    <nav className="flex gap-2" aria-label="출자금 신청 목록 페이지">
      <button className={input} disabled={loading || pages.length === 0} onClick={() => setPages(pages.slice(0, -1))}>이전</button>
      <button className={input} disabled={loading || next === null} onClick={() => { if (next) setPages([...pages, next]); }}>다음</button>
    </nav>
    <Sheet open={Boolean(receipt)} onOpenChange={(open) => { if (!open) setReceipt(""); }}>
      <SheetContent side="right" closeLabel="신청 상세 닫기"
        className="w-full gap-0 bg-white sm:max-w-[min(100%,42rem)]">
        <SheetHeader className="shrink-0 border-b px-5 py-4">
          <SheetTitle>신청 상세</SheetTitle><SheetDescription>{receipt}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {receipt && <ApplicationDetail key={receipt} receipt={receipt} onSaved={refresh} />}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}

function BankReconciliation() {
  const canUpload = useAdminAction("/admin/contributions", "upload");
  const canApprove = useAdminAction("/admin/contributions", "approve");
  const [reauthAction, setReauthAction] = useState<(proof: string) => Promise<void>>();
  const [states, setStates] = useState(["unmatched"]);
  const [directions, setDirections] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<BankTransfer[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [trade, setTrade] = useState<BankTransfer | null>(null);
  const [receipt, setReceipt] = useState("");
  const [amount, setAmount] = useState("");
  const [requestKey, setRequestKey] = useState("");
  const [allocationRows, setAllocationRows] = useState<{ id: string; receipt: string; amount: number }[]>([]);
  const [remaining, setRemaining] = useState<number>();
  const [cancelTarget, setCancelTarget] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    const query = new URLSearchParams({ page: String(page), q: search });
    for (const value of states.length ? states : ["unmatched", "matched"]) query.append("state", value);
    for (const value of directions) query.append("direction", value);
    membershipOperations.transfers(query).then(({ data, meta }) => {
      if (active) {
        setRows(data);
        setPages(meta?.totalPages ?? 1);
        if (meta && page > meta.totalPages) setPage(meta.totalPages);
      }
    }).catch((failure: Error) => {
      if (active) { setLoadError(failure.message); setRows([]); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, states, directions, search, revision]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("statement");
    if (!(file instanceof File) || !file.size) return;
    setActionError("");
    setFeedback("");
    if (!/\.(csv|xlsx)$/i.test(file.name) || file.size > 2 * 1024 * 1024) {
      setActionError("2MB 이하 CSV 또는 XLSX 파일을 선택해 주세요.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await membershipOperations.importTransfers(file);
      setFeedback(`신규 거래 ${data.inserted}건을 등록했습니다. 이미 등록된 거래 ${data.duplicates}건은 제외했습니다.`);
      form.reset();
      setStates(["unmatched"]);
      setDirections([]);
      setPage(1);
      setRevision((value) => value + 1);
    } catch (failure) {
      setActionError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function refreshAllocation(selected: BankTransfer) {
    if (selected.unallocated === undefined) return;
    const { data } = await membershipOperations.allocations(selected.id);
    setRemaining(data.unallocated);
    setAllocationRows(data.rows);
  }

  function selectTrade(selected: BankTransfer, candidate = "", suggested?: number) {
    setActionError("");
    setFeedback("");
    setReceipt(candidate);
    setRequestKey(crypto.randomUUID());
    setAmount(selected.unallocated && suggested ? String(Math.min(selected.unallocated, suggested)) : "");
    setAllocationRows([]);
    setRemaining(selected.unallocated);
    setCancelTarget("");
    setCancelReason("");
    setTrade(selected);
    if (selected.unallocated !== undefined) {
      setBusy(true);
      refreshAllocation(selected).catch((failure: Error) => setActionError(failure.message)).finally(() => setBusy(false));
    }
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!trade) return;
    setBusy(true);
    setActionError("");
    const selected = trade;
    async function persist(proof?: string) {
      if (remaining !== undefined) {
        const { data } = await membershipOperations.allocate(selected.id, receipt.trim(), Number(amount), requestKey, proof);
        setFeedback(data.shortfall ? `배분 완료 · 신청 미확인액 ${won(data.shortfall)}` : "배분 완료 · 신청 금액 확인");
        setRemaining(data.unallocated);
      } else {
        await membershipOperations.match(selected.id, receipt.trim(), proof);
        setFeedback(selected.direction === "deposit" ? "입금 확인을 기록했습니다." : "환급 지급 확인을 기록했습니다.");
      }
      setTrade(null);
      setRevision((value) => value + 1);
    }
    try {
      await persist();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 428) {
        setReauthAction(() => persist);
        return;
      }
      setActionError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel(event: FormEvent) {
    event.preventDefault();
    if (!trade || !cancelTarget) return;
    setBusy(true);
    setActionError("");
    try {
      await membershipOperations.cancelAllocation(cancelTarget, cancelReason.trim());
      await refreshAllocation(trade);
      setCancelTarget("");
      setCancelReason("");
      setRevision((value) => value + 1);
    } catch (failure) {
      setActionError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    {canUpload && <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="font-bold">은행 거래내역 가져오기</h2>
      <p className="max-w-3xl text-sm text-gray-600">
        조합 출자금 계좌의 관련 거래만 올려 주세요. 거래일자, 거래자명, 입금액, 출금액이 필요합니다.
        동일 거래를 구별하려면 은행의 거래고유번호를 포함해 주세요.
      </p>
      <form onSubmit={upload} className="flex flex-wrap items-center gap-3">
        <label className="text-sm">거래내역 파일 <input className={input} type="file" name="statement" accept=".csv,.xlsx" required /></label>
        <button disabled={busy || Boolean(loadError)} className={`${button} inline-flex items-center gap-2`}>
          <FileUp size={16} aria-hidden="true" /> 거래내역 업로드
        </button>
        <a download="출자금-거래내역-양식.csv" href={template} className="text-sm font-semibold text-[#204d40] underline">CSV 양식 받기</a>
      </form>
    </section>}
    <AdminListToolbar placeholder="거래일, 금액 또는 접수번호" onSearch={(query) => { setSearch(query); setPage(1); }}>
      <AdminCheckboxFilter label="대조 상태" options={[["unmatched", "확인 대기"], ["matched", "확인 완료"]]}
        selected={states} onChange={(values) => { setStates(values); setPage(1); }} />
      <AdminCheckboxFilter label="입출금 구분" options={[["deposit", "입금"], ["refund", "환급 출금"]]}
        selected={directions} onChange={(values) => { setDirections(values); setPage(1); }} />
    </AdminListToolbar>
    <p className="text-sm text-gray-600">입금은 접수일, 환급 출금은 환급 승인일을 거래일과 비교합니다. 거래일이 더 늦으면 접수번호로 직접 대조할 수 있습니다.</p>
    {feedback && <p role="status" className="text-sm font-semibold">{feedback}</p>}
    {loadError && <p role="alert" className="text-sm text-red-700">{loadError}</p>}
    {actionError && !trade && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
    <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50">
          <tr>{["거래일", "거래자명", "구분", "거래금액", "접수번호 / 후보"].map((label) =>
            <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr>
        </thead>
        <tbody className="divide-y">{!loading && rows.map((row) => <tr key={row.id}>
          <td className="whitespace-nowrap p-3">{row.trade_date}
            {row.department_id !== undefined && <span className="block text-xs text-slate-600">
              거래 #{row.id} · {row.department_id === null ? "부서 미분류" : `부서 #${row.department_id}`}
            </span>}
          </td><td className="p-3">{row.name}</td>
          <td className="p-3">{row.direction === "deposit" ? "입금" : "환급 출금"}</td>
          <td className="whitespace-nowrap p-3">{won(row.amount)}
            {row.unallocated !== undefined && !row.receipt &&
              <span className="mt-1 block text-xs text-slate-600">
                {row.unallocated === 0 ? "배분 완료" : row.allocated ? `남은 금액 ${won(row.unallocated)}` : "미확인"}
              </span>}
          </td>
          <td className="space-y-2 p-3">
            {row.receipt ? <span className="font-mono">{row.receipt}</span> : <>
              {row.candidates.map((candidate) => <div key={candidate.receipt}>
                {canApprove ? <button className={input} disabled={busy || (row.unallocated === undefined && candidate.expected_amount !== row.amount) || candidate.status === "received"}
                  onClick={() => selectTrade(row, candidate.receipt, candidate.expected_amount)}>
                  {membershipKinds[candidate.kind]} · {candidate.receipt} · {won(candidate.expected_amount)}
                  {candidate.expected_amount !== row.amount && row.unallocated === undefined ? " (금액 다름)" : ""}
                  {candidate.status === "received" ? " (신청 검토 필요)" : ""}
                </button> : <span>{membershipKinds[candidate.kind]} · {candidate.receipt} · {won(candidate.expected_amount)}</span>}
              </div>)}
              {!row.candidates.length && row.unallocated !== 0 && <p className="text-gray-500">같은 이름·날짜 후보 없음</p>}
              {canApprove && <button disabled={busy} className="font-semibold text-[#204d40] underline" onClick={() => selectTrade(row)}>{row.unallocated === undefined ? "접수번호로 대조" : "배분 내역 및 대조"}</button>}
            </>}
          </td>
        </tr>)}</tbody>
      </table>
      {loading && <p role="status" className="p-4 text-sm">거래내역을 불러오는 중…</p>}
      {!loading && !loadError && !rows.length && <p className="p-4 text-sm">표시할 거래가 없습니다.</p>}
    </div>
    <Pager page={page} pages={pages} setPage={setPage} />
    <Sheet open={Boolean(trade)} onOpenChange={(open) => { if (!open && !busy) { setTrade(null); setActionError(""); } }}>
      <SheetContent side="right" closeLabel="대조 닫기" className="bg-white">
        <SheetHeader><SheetTitle>은행 거래 확인</SheetTitle>
          <SheetDescription>{trade?.trade_date} · {trade?.name} · {trade && won(trade.amount)}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5">
          {remaining !== undefined && <p className="text-sm font-semibold">배분 가능한 금액 {won(remaining)}</p>}
          {(remaining === undefined || remaining > 0) && <form onSubmit={confirm} className="space-y-3">
            <label className="grid gap-1 text-sm">접수번호<input className={input} value={receipt} required
              pattern="[A-Fa-f0-9]{16}" maxLength={16} onChange={(event) => {
                setReceipt(event.target.value); setRequestKey(crypto.randomUUID());
              }} /></label>
            {remaining !== undefined && <label className="grid gap-1 text-sm">배분할 금액 (원)
              <input className={input} type="number" min={1} max={remaining} step={1} required value={amount}
                onChange={(event) => { setAmount(event.target.value); setRequestKey(crypto.randomUUID()); }} />
            </label>}
            <p className="text-sm text-gray-600">{remaining !== undefined
              ? "신청액보다 적게 배분하면 확인 대기로 남습니다. 초과분은 다른 신청에 배분할 수 있습니다."
              : trade?.direction === "deposit" ? "대조 후 신청 상세에서 가입 승인이나 증좌를 반영합니다."
                : "이미 지급한 출금 거래를 확인하면 탈퇴 및 환급 처리가 완료됩니다."}</p>
            <button disabled={busy} className={button}>{remaining === undefined ? "거래 확인 기록" : "배분 확인"}</button>
          </form>}
          {!!allocationRows.length && <ul className="divide-y rounded-lg border border-slate-200">
            {allocationRows.map((row) => <li className="flex flex-wrap items-center justify-between gap-2 p-2 text-sm" key={row.id}>
              <span>{row.receipt} · {won(row.amount)}</span>
              <button disabled={busy} className={input} onClick={() => setCancelTarget(row.id)}>배분 취소</button>
            </li>)}
          </ul>}
          {cancelTarget && <form onSubmit={cancel} className="space-y-2">
            <label className="grid gap-1 text-sm">배분 취소 사유
              <input className={input} minLength={3} maxLength={250} required value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)} />
            </label>
            <button disabled={busy} className={button}>취소 확인</button>
          </form>}
          {actionError && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
          {reauthAction && <AdminReverifyDialog purpose="finance" onClose={() => setReauthAction(undefined)} onVerified={reauthAction} />}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
