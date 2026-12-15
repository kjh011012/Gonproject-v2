import { useEffect, useState } from "react";
import { API_BASE_URL, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { useAdminAction } from "../../components/layouts/AdminLayout";

const periods = { day: "일간", week: "주간", month: "월간" } as const;
const weekdays: Record<string, string> = { mon: "월", tue: "화", wed: "수", thu: "목", fri: "금", sat: "토", sun: "일" };
type Period = keyof typeof periods;
type Summary = { start: string; end: string; received: number; completed: number; cancelled: number };
type Hours = { days: string[]; opening: string | null; closing: string | null };
const route = "/admin/reports/services";

export function AdminServiceReports({ exportOnly = false }: { exportOnly?: boolean }) {
  const canRead = useAdminAction("/admin/reports", "read");
  const canDownload = useAdminAction("/admin/reports", "download");
  const [period, setPeriod] = useState<Period>("week");
  const [rows, setRows] = useState<Summary[]>();
  const [hours, setHours] = useState<Hours>();
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (exportOnly) return;
    let live = true;
    requestJson<Hours>("/public/operating-hours", {}, API_BASE_URL)
      .then(({ data }) => { if (live) setHours(data); })
      .catch(() => {});
    return () => { live = false; };
  }, [exportOnly]);

  useEffect(() => {
    if (!canRead) return;
    let live = true;
    setRows(undefined);
    setError("");
    requestJson<Summary[]>(`${route}?period=${period}`, {}, PHASE1_API_BASE_URL)
      .then(({ data }) => { if (live) setRows(data); })
      .catch((failure: Error) => { if (live) setError(failure.message); });
    return () => { live = false; };
  }, [period, canRead]);

  async function download() {
    setDownloading(true);
    setExportError("");
    try {
      const response = await fetch(`${PHASE1_API_BASE_URL}${route}.csv?period=${period}`, {
        credentials: "include", cache: "no-store",
      });
      if (!response.ok || !response.headers.get("content-type")?.includes("text/csv")) {
        throw new Error("운영 집계 CSV를 내려받을 수 없습니다.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "service-summary.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setExportError(failure instanceof Error ? failure.message : "다운로드에 실패했습니다.");
    } finally {
      setDownloading(false);
    }
  }

  if (!canRead) return <h1 className="text-xl font-bold">데이터 내보내기</h1>;
  return <section className="space-y-4">
    <h1 className="text-xl font-bold">{exportOnly ? "데이터 내보내기" : "운영 리포트"}</h1>
    {hours?.days.length ? <p className="text-sm text-slate-700">
      공개 운영시간 {hours.days.map((day) => weekdays[day]).join(" · ")} {hours.opening}–{hours.closing}
    </p> : null}
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-semibold">집계 단위
        <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2">
          {Object.entries(periods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {canDownload && <button onClick={() => void download()} disabled={!rows || downloading}
        className="rounded-lg bg-[#1F6B78] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {downloading ? "다운로드 중…" : "서비스 집계 CSV"}
      </button>}
    </div>
    <p className="text-sm text-slate-600">접수일을 기준으로 묶고 각 신청의 현재 처리 상태를 집계합니다.</p>
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    {exportError && <p role="alert" className="text-sm text-red-800">{exportError}</p>}
    {!rows && !error && <p role="status" className="text-sm">운영 집계를 불러오는 중…</p>}
    {rows && <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50"><tr>
          {["접수 기간", "접수", "완료", "취소"].map((label) => <th className="whitespace-nowrap p-3" scope="col" key={label}>{label}</th>)}
        </tr></thead>
        <tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.start}>
          <th className="whitespace-nowrap p-3 font-medium" scope="row">{row.start === row.end ? row.start : `${row.start} ~ ${row.end}`}</th>
          <td className="p-3">{row.received.toLocaleString("ko-KR")}</td>
          <td className="p-3">{row.completed.toLocaleString("ko-KR")}</td>
          <td className="p-3">{row.cancelled.toLocaleString("ko-KR")}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
