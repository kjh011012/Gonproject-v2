import { useAdminAction } from "../../components/layouts/AdminLayout";
import { useEffect, useState, type FormEvent } from "react";
import { AdminCheckboxFilter, AdminListToolbar } from "../../components/admin/AdminListToolbar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import { dateLabel, membershipOperations, type BlacklistEntry } from "../../lib/api/membership";
import { Pager } from "./AdminMembership";

const button = "min-h-10 rounded-lg bg-[#204d40] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const input = "min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";

export function AdminBlacklistPage() {
  const canUpdate = useAdminAction("/admin/blacklist", "update");
  const [rows, setRows] = useState<BlacklistEntry[]>([]);
  const [states, setStates] = useState(["true"]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [operation, setOperation] = useState<"add" | "release" | null>(null);
  const [number, setNumber] = useState("");
  const [reason, setReason] = useState("");
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ q: search, page: String(page) });
    for (const state of states.length ? states : ["true", "false"]) query.append("active", state);
    membershipOperations.blacklist(query).then(({ data, meta }) => {
      if (!live) return;
      setRows(data);
      setPages(meta?.totalPages ?? 1);
      if (meta && page > meta.totalPages) setPage(meta.totalPages);
    }).catch((issue: Error) => {
      if (live) { setRows([]); setError(issue.message); }
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [states, search, page, revision]);

  function open(action: "add" | "release", memberNo = "") {
    setOperation(action);
    setNumber(memberNo);
    setReason("");
    setFailure("");
    setNotice("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    try {
      await membershipOperations.changeBlacklist(number.trim(), operation === "add", reason.trim());
      setNotice(operation === "add" ? "블랙리스트에 등록했습니다." : "블랙리스트에서 해제했습니다.");
      setOperation(null);
      setRevision((value) => value + 1);
    } catch (issue) {
      setFailure((issue as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-5 text-[#20352c]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">블랙리스트</h1>
        <p className="mt-2 text-sm text-gray-600">조합원 연번으로 명단에 등록하고 등록·해제 사유를 기록합니다.</p>
      </div>
      {canUpdate && <button className={button} onClick={() => open("add")} disabled={Boolean(error)}>명단 등록</button>}
    </header>
    <AdminListToolbar placeholder="이름 또는 조합원 번호" onSearch={(query) => { setSearch(query); setPage(1); }}>
      <AdminCheckboxFilter label="블랙리스트 상태" options={[["true", "등록"], ["false", "해제"]]} selected={states}
        onChange={(values) => { setStates(values); setPage(1); }} />
    </AdminListToolbar>
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50"><tr>
          {["조합원", "연번", "처리 사유", "처리 관리자", "처리일", "상태", "관리"].map((label) =>
            <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}
        </tr></thead>
        <tbody className="divide-y">{!loading && rows.map((row) => <tr key={row.member_no}>
          <td className="p-3 font-semibold">{row.display_name}</td><td className="p-3 font-mono">{row.member_no}</td>
          <td className="min-w-40 break-words p-3">{row.reason}</td><td className="p-3">{row.administrator}</td>
          <td className="whitespace-nowrap p-3">{dateLabel(row.updated_at)}</td>
          <td className="whitespace-nowrap p-3">{row.active ? "등록" : "해제"}</td>
          <td className="p-3">{canUpdate && row.active && <button className={input} onClick={() => open("release", row.member_no)}>해제</button>}</td>
        </tr>)}</tbody>
      </table>
      {loading && <p role="status" className="p-4 text-sm">명단을 불러오는 중…</p>}
      {!loading && !error && !rows.length && <p className="p-4 text-sm">표시할 조합원이 없습니다.</p>}
    </div>
    <Pager page={page} pages={pages} setPage={setPage} />
    <Sheet open={Boolean(operation)} onOpenChange={(isOpen) => { if (!isOpen && !busy) setOperation(null); }}>
      <SheetContent side="right" closeLabel="명단 관리 닫기" className="bg-white">
        <SheetHeader><SheetTitle>{operation === "add" ? "명단 등록" : "명단 해제"}</SheetTitle>
          <SheetDescription>처리한 관리자와 사유가 기록됩니다.</SheetDescription>
        </SheetHeader>
        <form onSubmit={save} className="space-y-4 px-4 pb-5">
          <label className="grid gap-1 text-sm">조합원 연번<input className={input} value={number} required
            maxLength={30} readOnly={operation === "release"} onChange={(event) => setNumber(event.target.value)} /></label>
          <label className="grid gap-1 text-sm">처리 사유<textarea className={input} rows={4} value={reason} required
            maxLength={300} onChange={(event) => setReason(event.target.value)} /></label>
          {failure && <p role="alert" className="text-sm text-red-700">{failure}</p>}
          <button className={button} disabled={busy || !number.trim() || !reason.trim()}>{operation === "add" ? "등록하기" : "해제하기"}</button>
        </form>
      </SheetContent>
    </Sheet>
  </div>;
}
