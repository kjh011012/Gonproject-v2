import { useCallback, useEffect, useState } from "react";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { AdminReverifyDialog } from "./AdminReverifyDialog";
import { useAdminAction } from "../layouts/AdminLayout";

const ownPath = "/admin/service-exports";
const reviewPath = "/admin/security/service-exports";
const kindLabels = { requests: "서비스 접수", calendar: "서비스 일정" } as const;
const button = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-40";
const input = "min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm";
type Base = { id: string; kind: keyof typeof kindLabels; created_at: string };
type RequestItem = Base & { decision: "approved" | "rejected" | null; used_at: string | null; active: boolean };
type Pending = Base & { start: string; end: string; reason: string; requested_by: number };
type FileReview = { id: string; reason: string; requested_by: number };
const filesPath = "/admin/security/file-downloads";

function status(row: RequestItem) {
  if (row.decision === "rejected") return "반려";
  if (row.used_at) return "다운로드 완료";
  if (!row.active) return "만료";
  return row.decision === "approved" ? "승인 완료" : "승인 대기";
}

export function ProtectedServiceExport() {
  const canRequest = useAdminAction("/admin/export", "create");
  const canApprove = useAdminAction("/admin/export", "approve");
  const canDownload = useAdminAction("/admin/export", "download");
  const [own, setOwn] = useState<RequestItem[]>();
  const [reviews, setReviews] = useState<Pending[]>();
  const [fileReviews, setFileReviews] = useState<FileReview[]>();
  const [downloadId, setDownloadId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [requested, awaiting, files] = await Promise.allSettled([
      requestJson<RequestItem[]>(ownPath, {}, PHASE1_API_BASE_URL),
      canApprove ? requestJson<Pending[]>(reviewPath, {}, PHASE1_API_BASE_URL) : Promise.resolve(undefined),
      canApprove ? requestJson<FileReview[]>(filesPath, {}, PHASE1_API_BASE_URL) : Promise.resolve(undefined),
    ]);
    if (requested.status === "fulfilled") setOwn(requested.value.data);
    if (awaiting.status === "fulfilled") setReviews(awaiting.value?.data);
    if (files.status === "fulfilled") setFileReviews(files.value?.data);
  }, [canApprove]);

  useEffect(() => { void load(); }, [load]);

  async function act(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "처리 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  }

  const post = (path: string, data?: unknown) => requestJson(path, {
    method: "POST", body: data === undefined ? undefined : JSON.stringify(data),
  }, PHASE1_API_BASE_URL);

  async function download(id: string, proof: string) {
    const response = await fetch(`${PHASE1_API_BASE_URL}${ownPath}/${id}/download`, {
      method: "POST", credentials: "include", cache: "no-store", headers: { "X-Admin-Reverify": proof },
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/csv")) {
      const failure = await response.json().catch(() => null);
      throw new Error(failure?.error?.message ?? "승인된 파일을 다운로드할 수 없습니다.");
    }
    const uri = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = uri;
    link.download = "approved-service-export.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(uri), 1000);
  }

  if (!own && !reviews && !fileReviews) return null;
  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-bold">보호 데이터 내보내기</h2>
      <button className={button} disabled={busy} onClick={() => void act(load)}>새로고침</button>
    </div>
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    {own && <>
      {canRequest && <form className="grid gap-3 lg:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        void act(async () => { await post(ownPath, values); form.reset(); });
      }}>
        <label className="grid gap-1 text-sm font-semibold">자료 종류
          <select name="kind" className={input}>{Object.entries(kindLabels).map(([key, label]) =>
            <option value={key} key={key}>{label}</option>)}</select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">사용 목적
          <input name="reason" className={input} required minLength={3} maxLength={250} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">시작일<input name="start" type="date" className={input} required /></label>
        <label className="grid gap-1 text-sm font-semibold">종료일<input name="end" type="date" className={input} required /></label>
        <button className={button} disabled={busy}>내보내기 승인 요청</button>
      </form>}
      {!!own.length && <ul className="space-y-2 border-t border-slate-200 pt-3">
        {own.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{kindLabels[row.kind]} · {row.created_at.slice(0, 10)} · {status(row)}</span>
          {canDownload && row.decision === "approved" && row.active && !row.used_at &&
            <button className={button} disabled={busy} onClick={() => setDownloadId(row.id)}>승인된 CSV 다운로드</button>}
        </li>)}
      </ul>}
    </>}
    {reviews && <div className="space-y-2 border-t border-slate-200 pt-3">
      <h3 className="font-semibold">다른 관리자의 승인 요청</h3>
      {!reviews.length && <p className="text-sm text-slate-600">승인 대기 중인 요청이 없습니다.</p>}
      {reviews.map((row) => <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm" key={row.id}>
        <div><p className="font-semibold">{kindLabels[row.kind]} · {row.start} ~ {row.end}</p>
          <p>{row.reason}</p><p className="text-xs text-slate-600">요청 관리자 #{row.requested_by}</p></div>
        <div className="flex gap-2">
          {(["approved", "rejected"] as const).map((decision) =>
            <button type="button" className={button} disabled={busy} key={decision} onClick={() => void act(async () => {
              await post(`${reviewPath}/${row.id}/decision`, { decision });
            })}>{decision === "approved" ? "승인" : "반려"}</button>)}
        </div>
      </div>)}
    </div>}
    {fileReviews && <div className="space-y-2 border-t border-slate-200 pt-3">
      <h3 className="font-semibold">보호 첨부 승인 요청</h3>
      {!fileReviews.length && <p className="text-sm text-slate-600">승인 대기 중인 첨부가 없습니다.</p>}
      {fileReviews.map((item) => <div className="flex flex-wrap items-center justify-between gap-2" key={item.id}>
        <p className="text-sm">요청 관리자 #{item.requested_by} · {item.reason}</p>
        <div className="flex gap-2">{(["approve", "reject"] as const).map((decision) =>
          <button type="button" key={decision} disabled={busy} className={button}
            onClick={() => void act(async () => { await post(`${filesPath}/${item.id}/${decision}`); })}>
            {decision === "approve" ? "첨부 승인" : "첨부 반려"}
          </button>)}</div>
      </div>)}
    </div>}
    {downloadId && <AdminReverifyDialog purpose="exports" onClose={() => setDownloadId(undefined)} onVerified={async (proof) => {
      await download(downloadId, proof);
      await load();
    }} />}
  </section>;
}
