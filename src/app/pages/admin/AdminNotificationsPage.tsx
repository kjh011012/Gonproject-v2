import { useAdminAction } from "../../components/layouts/AdminLayout";
import { useEffect, useState } from "react";
import { API_BASE_URL, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

type Rule = { kind: "receipt" | "dispatch"; channel: string; trigger: string; fields: string[]; enabled: boolean };
type Activity = { kind: string; status: string; total: number };
const names: Record<string, string> = { receipt: "접수번호 안내", dispatch: "담당자 배정" };
const statuses: Record<string, string> = {
  pending: "처리 대기", accepted: "발송사 접수", failed: "실패", unknown: "결과 미확인",
  unavailable: "발송 불가", link: "링크 전달",
};

export function AdminNotificationsPage() {
  const canUpdate = useAdminAction("/admin/notifications", "update");
  const [rules, setRules] = useState<Rule[]>();
  const [activity, setActivity] = useState<Activity[]>();
  const [ruleError, setRuleError] = useState("");
  const [activityError, setActivityError] = useState("");
  const [editable, setEditable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let live = true;
    requestJson<Rule[]>("/public/notification-rules", {}, API_BASE_URL)
      .then(({ data }) => { if (live) setRules(data); })
      .catch((failure: Error) => { if (live) setRuleError(failure.message); });
    requestJson<Rule[]>("/admin/settings/notification-rules", {}, PHASE1_API_BASE_URL)
      .then(() => { if (live) setEditable(true); })
      .catch(() => { if (live) setEditable(false); });
    requestJson<Activity[]>("/admin/notifications/activity", {}, PHASE1_API_BASE_URL)
      .then(({ data }) => { if (live) setActivity(data); })
      .catch((failure: Error) => { if (live) setActivityError(failure.message); });
    return () => { live = false; };
  }, []);
  return <section className="space-y-5">
    <h1 className="text-xl font-bold">알림 설정</h1>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <h2 className="p-4 font-semibold">현재 발송 규칙</h2>
      {ruleError && <p className="px-4 pb-3 text-sm" role="alert">{ruleError}</p>}
      {!rules && !ruleError && <p className="px-4 pb-3 text-sm" role="status">발송 규칙을 불러오는 중…</p>}
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (!canUpdate) return;
        const fields = new FormData(event.currentTarget);
        setSaving(true);
        setSaved(false);
        setRuleError("");
        try {
          const { data } = await requestJson<Rule[]>("/admin/settings/notification-rules", {
            method: "PATCH", body: JSON.stringify({ receipt: fields.has("receipt"), dispatch: fields.has("dispatch") }),
          }, PHASE1_API_BASE_URL);
          setRules(data);
          setSaved(true);
        } catch (error) {
          setRuleError(error instanceof Error ? error.message : "발송 규칙을 저장할 수 없습니다.");
        } finally {
          setSaving(false);
        }
      }}>
        <ul className="divide-y">{rules?.map((rule) => <li className="p-4 text-sm" key={`${rule.kind}-${rule.enabled}`}>
        <p className="font-semibold">{names[rule.kind]} · {rule.channel}</p>
        <p className="mt-1 text-slate-700">{rule.trigger}</p>
        <p className="mt-1 text-xs text-slate-600">포함 항목 {rule.fields.join(" · ")}</p>
        {canUpdate && editable ? <label className="mt-2 flex items-center gap-2">
          <input type="checkbox" name={rule.kind} defaultChecked={rule.enabled} /> 발송 사용
        </label> : <p className="mt-2 text-slate-600">{rule.enabled ? "발송 사용" : "발송 중지"}</p>}
        </li>)}</ul>
        {canUpdate && editable && rules && <button type="submit" disabled={saving} className="m-4 rounded bg-slate-900 px-3 py-2 text-sm text-white">발송 규칙 저장</button>}
        {saved && <p className="px-4 pb-3 text-sm" role="status">발송 규칙을 저장했습니다.</p>}
      </form>
    </section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <h2 className="p-4 font-semibold">최근 30일 발송 상태</h2>
      {activityError && <p className="px-4 pb-3 text-sm" role="alert">{activityError}</p>}
      {!activity?.length && !activityError && <p className="px-4 pb-3 text-sm">
        {activity ? "기록된 발송이 없습니다." : "발송 상태를 불러오는 중…"}
      </p>}
      {!!activity?.length && <table className="w-full text-left text-sm">
        <thead className="bg-slate-50"><tr>
          {["알림", "상태", "건수"].map((label) => <th className="p-3" key={label} scope="col">{label}</th>)}
        </tr></thead>
        <tbody>{activity.map((row) => <tr className="border-t border-slate-100" key={`${row.kind}-${row.status}`}>
          <td className="p-3">{names[row.kind]}</td><td className="p-3">{statuses[row.status] ?? row.status}</td>
          <td className="p-3">{row.total.toLocaleString("ko-KR")}</td>
        </tr>)}</tbody>
      </table>}
    </section>
  </section>;
}
