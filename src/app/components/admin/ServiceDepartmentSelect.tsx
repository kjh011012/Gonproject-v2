import { useEffect, useState } from "react";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

type Options = { required: boolean; departments: { id: number; name: string }[] };

export function ServiceDepartmentSelect({ onChange }: { onChange?: (id: number | null) => void }) {
  const [options, setOptions] = useState<Options>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    requestJson<Options>("/admin/services/departments", {}, PHASE1_API_BASE_URL)
      .then(({ data }) => { if (active) setOptions(data); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);
  if (error) return <p role="alert" className="text-sm text-red-800">{error}</p>;
  if (!options) return <p role="status" className="text-sm">부서 목록을 불러오는 중…</p>;
  return <label className="grid gap-1 text-sm">처리 부서
    <select name="department_id" required={options.required} className="rounded-lg border bg-white p-2.5"
      onChange={(event) => onChange?.(Number(event.target.value) || null)}>
      <option value="">{options.required ? "부서 선택" : "미분류"}</option>
      {options.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  </label>;
}
