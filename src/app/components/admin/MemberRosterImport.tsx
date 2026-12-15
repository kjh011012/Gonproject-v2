import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, FileSpreadsheet, Upload } from "lucide-react";
import { ApiError, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";

const path = "/admin/membership/member-imports";
const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 disabled:opacity-40";
const primary = `${button} border-blue-700 bg-blue-700 text-white`;
const labels = {
  ready: "신규", candidate: "중복·수정 후보", duplicate: "중복 차단", invalid: "오류", hold: "검토 필요",
  reviewed: "검토 완료", skipped: "제외", registered: "등록 완료",
};
const reasons: Record<string, string> = {
  formula_or_error: "수식 또는 셀 오류", length: "허용 길이 초과", value: "유효하지 않은 값",
  unconfirmed: "원본 의미 확인 필요", format: "형식 확인 필요", required: "필수값 누락",
};
type Batch = { id: string; state: "pending" | "approved"; created_at: string; expires_at: string };
type Row = {
  line: number; status: keyof typeof labels; number?: string; canRegister?: boolean;
  fields?: Record<string, string | number | null>; issues?: string[];
  matches?: { ref: string; fields: string[]; blocking: boolean }[]; matchCount?: number;
};
type Preview = Batch & { page: number; pages: number; total: number; rows: Row[]; excluded: Record<string, number> };
type BatchList = { batches: Batch[]; columns: Record<string, string> };
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "명부 요청을 처리할 수 없습니다.";
const api = <T,>(suffix = "", init?: RequestInit) => requestJson<T>(path + suffix, init, PHASE1_API_BASE_URL);

function timestamp(value: string) {
  return new Date(value + "Z").toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
}

export function MemberRosterImport({ onSaved }: { onSaved: () => void }) {
  const [info, setInfo] = useState<BatchList>();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    api<BatchList>().then(({ data }) => { if (active) setInfo(data); }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function action(run: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await run();
    } catch (failure) {
      setError(errorMessage(failure));
      if (failure instanceof ApiError && failure.status === 410) {
        setPreview(undefined);
        setInfo((await api<BatchList>().catch(() => null))?.data ?? info);
      }
    } finally {
      setBusy(false);
    }
  }

  async function load(batch: string, page = 1) {
    setConfirm(false);
    const { data } = await api<Preview>(`/${batch}?page=${page}`);
    setPreview(data);
  }

  if (!info) return null;
  const columns = info.columns;

  return <>
    <button className={button} onClick={() => setOpen(true)}><FileSpreadsheet className="size-4" />가상 명부 가져오기</button>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" closeLabel="닫기" className="flex h-full w-full flex-col overflow-y-auto bg-white sm:max-w-4xl">
        <SheetHeader className="pr-12">
          <SheetTitle>가상 조합원 명부 가져오기</SheetTitle>
          <SheetDescription>가상 XLSX로 등록을 검증합니다. 승인 결과는 로컬 테스트 명부에 보관됩니다.</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-4 pb-8 sm:px-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {busy && <p role="status" className="text-sm text-slate-600">처리 중…</p>}
          {!preview ? <>
            <form className="space-y-3 rounded-xl border border-slate-200 p-4" onSubmit={(event) => {
              event.preventDefault();
              const file = fileInput.current?.files?.[0];
              if (!file) return;
              if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > 2 * 1024 * 1024) {
                setError("2MB 이하의 XLSX 파일을 선택해 주세요.");
                return;
              }
              void action(async () => {
                const { data } = await api<{ id: string }>("", {
                  method: "POST", headers: { "Content-Type": xlsx }, body: file,
                });
                await load(data.id);
              });
            }}>
              <label className="block text-sm font-semibold" htmlFor="roster-xlsx">가상 조합원 명부 파일</label>
              <input id="roster-xlsx" ref={fileInput} type="file" required accept=".xlsx" className="block max-w-full text-sm" />
              <div className="text-sm text-slate-600">시트 1장 · 18개 헤더 · 최대 500행 / 2MB</div>
              <details className="text-sm text-slate-600"><summary className="cursor-pointer">필요한 헤더 보기</summary>
                <p className="mt-2 leading-6">{Object.values(columns).join(" · ")}</p>
              </details>
              <button className={primary} disabled={busy} type="submit"><Upload className="size-4" />검증하고 미리보기</button>
            </form>
            <section aria-labelledby="roster-recent">
              <h3 className="mb-2 font-semibold" id="roster-recent">최근 가져오기</h3>
              {!info.batches.length && <p className="text-sm text-slate-600">저장된 작업이 없습니다.</p>}
              <ul className="divide-y divide-slate-200">
                {info.batches.map((batch) => <li key={batch.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{timestamp(batch.created_at)} · {batch.state === "approved" ? "등록 완료" : "검토 중"} · <span className="font-mono">{batch.id.slice(0, 8)}</span></span>
                  <button className={button} aria-label={`열기 ${batch.id.slice(0, 8)}`} disabled={busy} onClick={() => void action(() => load(batch.id))}>열기</button>
                </li>)}
              </ul>
            </section>
          </> : <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button className={button} disabled={busy} onClick={() => void action(async () => {
                setPreview(undefined);
                setInfo((await api<BatchList>()).data);
              })}><ArrowLeft className="size-4" />작업 목록</button>
              <p className="text-sm text-slate-600">{preview.state === "pending" ? `검토 기한 ${timestamp(preview.expires_at)}` : "로컬 테스트 명부 등록 완료"}</p>
            </div>
            <div>
              <h3 className="font-semibold">{preview.state === "pending" ? "검증 결과와 행별 검토" : "승인 결과"} · {preview.total}행</h3>
              <p className="mt-1 text-sm text-slate-600">
                {[["blank", "빈 행"], ["hidden", "숨김"], ["merged", "병합"], ["repeated", "반복 헤더"], ["total", "합계"]]
                  .map(([key, label]) => `${label} ${preview.excluded[key] ?? 0}`).join(" · ")}
              </p>
            </div>
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {preview.rows.map((row) => <li className="space-y-2 px-4 py-3 text-sm" key={row.line}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3"><span className="font-semibold">{row.line}행</span>
                    {row.fields?.name && <span>{row.fields.name}</span>}{row.fields?.phone && <span>{row.fields.phone}</span>}
                    <span className="font-medium text-blue-800">{labels[row.status]}</span>
                    {row.number && <span className="font-mono">{row.number}</span>}
                  </div>
                  {preview.state === "pending" && <div className="flex gap-2">
                    {row.status !== "skipped" && <button className={button} disabled={busy} onClick={() => void action(() => review(row.line, "skip"))}>제외</button>}
                    {row.canRegister && row.status !== "reviewed" && <button className={button} disabled={busy} onClick={() => void action(() => review(row.line, "register"))}>신규로 확인</button>}
                  </div>}
                </div>
                {!!row.issues?.length && <ul className="list-disc space-y-1 pl-4 text-slate-700">
                  {row.issues.map((issue) => {
                    const [, field, reason] = issue.split(":");
                    return <li key={issue}>{columns[field]} · {reasons[reason]}</li>;
                  })}
                </ul>}
                {!!row.matches?.length && <details className="text-slate-700">
                  <summary className="cursor-pointer">일치 후보 {row.matchCount}건</summary>
                  <ul className="mt-1 list-disc pl-4">{row.matches.map((match, index) =>
                    <li key={index}>{match.ref} · {match.fields.map((field) => columns[field]).join(", ")}{match.blocking ? " · 등록 차단" : ""}</li>)}</ul>
                </details>}
                {row.fields && <details className="text-slate-700">
                  <summary className="cursor-pointer">18개 필드 미리보기</summary>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-3">{Object.entries(columns).map(([field, label]) =>
                    <div key={field}><dt className="font-semibold">{label}</dt><dd>{row.fields?.[field] ?? "비어 있음"}</dd></div>)}</dl>
                </details>}
              </li>)}
            </ul>
            <nav aria-label="명부 검토 페이지" className="flex items-center gap-3 text-sm">
              <button className={button} disabled={busy || preview.page <= 1} onClick={() => void action(() => load(preview.id, preview.page - 1))}><ArrowLeft className="size-4" />이전</button>
              <span>{preview.page} / {preview.pages}</span>
              <button className={button} disabled={busy || preview.page >= preview.pages} onClick={() => void action(() => load(preview.id, preview.page + 1))}>다음<ArrowRight className="size-4" /></button>
            </nav>
            {preview.state === "pending" && <div className="space-y-3 border-t border-slate-200 pt-4">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
                검토를 마쳤으며 가상 조합원만 등록합니다.
              </label>
              <button className={primary} disabled={!confirm || busy} onClick={() => void action(async () => {
                await api(`/${preview.id}/approve`, { method: "POST", body: JSON.stringify({ confirmed: true }) });
                await load(preview.id);
                onSaved();
              })}>승인하고 등록</button>
            </div>}
          </>}
        </div>
      </SheetContent>
    </Sheet>
  </>;

  async function review(line: number, decision: "register" | "skip") {
    if (!preview) return;
    await api(`/${preview.id}/rows/${line}`, { method: "PATCH", body: JSON.stringify({ decision }) });
    await load(preview.id, preview.page);
  }
}
