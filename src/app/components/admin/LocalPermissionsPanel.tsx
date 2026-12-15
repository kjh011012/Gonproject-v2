import { useEffect, useState } from "react";
import { ApiError, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { AdminReverifyDialog } from "./AdminReverifyDialog";

const areas = { membership: "조합원", finance: "출자금", service: "서비스", security: "보안 관리", content: "콘텐츠", audit: "감사 조회" } as const;
type Area = keyof typeof areas;
type Permission = { id: number; email: string; enabled: boolean; area: Area | null; staff_restricted: boolean; staff_id: number | null };
type StaffOption = { id: number; name: string };
const path = "/admin/security/permissions";

export function LocalPermissionsPanel() {
  const [rows, setRows] = useState<Permission[]>();
  const [unsupported, setUnsupported] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [enrollment, setEnrollment] = useState<{ url: string; method?: "PUT"; payload?: Record<string, string | boolean> }>();
  const [issued, setIssued] = useState("");
  async function load() {
    const { data } = await requestJson<Permission[]>(path, {}, PHASE1_API_BASE_URL);
    setRows(data);
  }
  useEffect(() => {
    void load().catch((failure: unknown) => {
      if (failure instanceof ApiError && failure.status === 404) setUnsupported(true);
      else setError(failure instanceof Error ? failure.message : "계정 권한을 불러오지 못했습니다.");
    });
    void requestJson<StaffOption[]>("/admin/security/service-staff", {}, PHASE1_API_BASE_URL)
      .then(({ data }) => setStaff(data)).catch(() => setStaff([]));
  }, []);
  const accounts = new Map<number, Permission>();
  for (const row of rows ?? []) accounts.set(row.id, row);
  return <section className="space-y-4">
    <h1 className="text-xl font-bold">계정 및 권한</h1>
    {rows && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      const email = String(new FormData(event.currentTarget).get("email"));
      setIssued("");
      setEnrollment({ url: "/admin/security/accounts/invite", payload: { email } });
    }}>
      <label className="grid gap-1 text-sm">새 관리자 이메일
        <input type="email" name="email" className="rounded border px-3 py-2" required />
      </label>
      <button type="submit" className="rounded bg-slate-900 px-3 py-2 text-white">등록 코드 발급</button>
    </form>}
    {issued && <div className="space-y-2 rounded border p-3" role="status">
      <p>일회용 등록 코드는 15분간 유효합니다. 본인 확인 후 해당 관리자에게 직접 전달해 주세요.</p>
      <output className="select-all break-all font-mono">{issued}</output>
      <button className="ml-3" type="button" onClick={() => setIssued("")}>닫기</button>
    </div>}
    {enrollment && <AdminReverifyDialog purpose="accounts" onClose={() => setEnrollment(undefined)} onVerified={async (proof) => {
      const { data } = await requestJson<{ token?: string }>(enrollment.url, {
        method: enrollment.method ?? "POST", headers: { "X-Admin-Reverify": proof },
        body: enrollment.payload ? JSON.stringify(enrollment.payload) : undefined,
      }, PHASE1_API_BASE_URL);
      if (data.token) setIssued(data.token);
      await load();
    }} />}
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    {unsupported && <p role="status">이 연결에서는 계정 및 권한 관리 기능을 사용할 수 없습니다.</p>}
    {!unsupported && !rows && !error && <p role="status">계정 권한을 불러오는 중…</p>}
    {rows && <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead><tr><th className="p-3">관리자 계정</th><th className="p-3">상태</th>
          {Object.values(areas).map((label) => <th className="p-3" key={label}>{label}</th>)}
          <th className="p-3">서비스 업무 범위</th><th className="p-3">계정 관리</th></tr></thead>
        <tbody>{[...accounts.values()].map((account) => <tr key={account.id} className="border-t border-slate-100">
          <td className="p-3">{account.email}</td><td className="p-3">{account.enabled ? "활성" : "비활성"}</td>
          {(Object.keys(areas) as Area[]).map((area) => <td key={area} className="p-3">
            <input type="checkbox" aria-label={`${account.email} ${areas[area]} 권한`} disabled={saving || !account.enabled}
              checked={rows.some((row) => row.id === account.id && row.area === area)}
              onChange={async (event) => {
                if (area === "security" || area === "audit") {
                  setEnrollment({ url: `${path}/${account.id}/${area}`, method: "PUT", payload: { granted: event.target.checked } });
                  return;
                }
                setSaving(true);
                setError("");
                try {
                  await requestJson(`${path}/${account.id}/${area}`, {
                    method: "PUT", body: JSON.stringify({ granted: event.target.checked }),
                  }, PHASE1_API_BASE_URL);
                  await load();
                } catch (failure) {
                  setError(failure instanceof Error ? failure.message : "권한을 변경하지 못했습니다.");
                } finally {
                  setSaving(false);
                }
              }} />
          </td>)}
          <td className="p-3">
            <form className="flex flex-wrap items-center gap-2" onSubmit={async (event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("assignment");
              if (saving || !value || value === "all") return;
              setSaving(true);
              setError("");
              try {
                await requestJson(`/admin/security/service-staff/${account.id}`, {
                  method: "PUT", body: JSON.stringify({ staff_id: value === "blocked" ? null : Number(value) }),
                }, PHASE1_API_BASE_URL);
                await load();
              } catch (failure) {
                setError(failure instanceof Error ? failure.message : "서비스 업무 범위를 변경하지 못했습니다.");
              } finally {
                setSaving(false);
              }
            }}>
              <select key={`${account.staff_restricted}-${account.staff_id}`} name="assignment"
                aria-label={`${account.email} 서비스 담당자`} className="rounded border border-slate-300 px-2 py-1"
                defaultValue={account.staff_restricted ? account.staff_id ?? "blocked" : "all"}>
                <option value="all" disabled>전체 운영</option>
                <option value="blocked">서비스 접근 차단</option>
                {account.staff_id && !staff.some((item) => item.id === account.staff_id) &&
                  <option value={account.staff_id} disabled>비활성 담당자 #{account.staff_id}</option>}
                {staff.map((item) => <option key={item.id} value={item.id}>{item.name} 배정 건만</option>)}
              </select>
              <button className="rounded border border-slate-300 px-2 py-1" disabled={saving || !account.enabled}>적용</button>
            </form>
          </td>
          <td className="p-3">
            <button type="button" className="mr-2 whitespace-nowrap rounded border border-slate-300 px-2 py-1" disabled={saving}
              onClick={() => { setIssued(""); setEnrollment({ url: `/admin/security/accounts/${account.id}/recover` }); }}>OTP 복구 코드</button>
            <button type="button" className="whitespace-nowrap rounded border border-slate-300 px-2 py-1" disabled={saving}
              onClick={() => setEnrollment({ url: `/admin/security/accounts/${account.id}/state`, method: "PUT",
                payload: { enabled: !account.enabled } })}>{account.enabled ? "비활성 처리" : "활성 처리"}</button>
          </td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
