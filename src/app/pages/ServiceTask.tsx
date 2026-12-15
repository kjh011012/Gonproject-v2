import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { seoulTime, serviceRequest, workStatuses, type StaffTask } from "../lib/api/serviceDispatch";

const actions: Record<string, string> = { accept: "배정 수락", decline: "배정 거절", start: "서비스 시작", complete: "서비스 완료" };

export function ServiceTaskPage() {
  const { token = "" } = useParams();
  const [task, setTask] = useState<StaffTask | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  useEffect(() => {
    let active = true;
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
      setError("배정 링크를 확인해 주세요.");
      return;
    }
    serviceRequest<StaffTask>("/public/service-task", { token })
      .then(({ data }) => { if (active) setTask(data); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [token]);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const { data } = await serviceRequest<StaffTask>("/public/service-task/action", { token, action: confirmation });
      setTask(data);
      setConfirmation("");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
    <section className="mx-auto max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-semibold text-[#1F6B78]">G온돌봄</p>
      <h1 className="text-2xl font-bold">서비스 배정 요청</h1>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!task && !error && <p role="status" className="text-sm text-slate-600">배정 내용을 불러오는 중…</p>}
      {task && <>
        <dl className="grid gap-3 border-y border-slate-100 py-4 text-sm">
          <div><dt className="text-slate-600">서비스</dt><dd className="font-semibold">{task.service}</dd></div>
          {task.start && <div><dt className="text-slate-600">일정 (한국시간)</dt><dd>{seoulTime(task.start)} ~ {seoulTime(task.end)}</dd></div>}
          <div><dt className="text-slate-600">상태</dt><dd className="font-semibold">{workStatuses[task.status]}</dd></div>
        </dl>
        {(task.status === "accepted" || task.status === "in_progress") && <p className="text-sm text-slate-600">방문 장소와 신청자 연락처는 사무국에서 확인해 주세요.</p>}
        {confirmation ? <div className="space-y-3">
          <p className="text-sm">{actions[confirmation]} 처리하시겠습니까?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className="rounded-lg border border-slate-300 px-4 py-2 text-sm" onClick={() => setConfirmation("")}>돌아가기</button>
            <button type="button" disabled={busy} className="rounded-lg bg-[#1F6B78] px-4 py-2 text-sm font-semibold text-white"
              onClick={() => void submit()}>{busy ? "처리 중…" : actions[confirmation]}</button>
          </div>
        </div> : <div className="flex flex-wrap gap-2">
          {task.actions.map((action) => <button type="button" key={action} onClick={() => setConfirmation(action)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${action === "decline" ? "border border-slate-300" : "bg-[#1F6B78] text-white"}`}>
            {actions[action]}
          </button>)}
        </div>}
      </>}
    </section>
  </main>;
}
