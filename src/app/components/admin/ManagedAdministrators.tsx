import { useEffect, useState, type FormEvent } from "react";
import { AdminReverifyDialog } from "./AdminReverifyDialog";
import { LocalPermissionsPanel } from "./LocalPermissionsPanel";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { ApiError, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

type Grants = Record<string, Record<string, boolean>>;
type Role = { id: number; name: string; permissions: Grants };
type DataScope = {
  department_ids?: number[] | null; staff_ids?: number[] | null; request_ids?: number[] | null;
  personal?: boolean; financial?: boolean; member_records?: boolean;
};
type Account = {
  id: number; identifier: string; name?: string; department?: string; duties?: string; enabled: boolean;
  activate_on_enrollment?: boolean; created_at: string; last_login: string | null; otp_registered: boolean;
  otp_registered_at: string | null; issued_at: string | null; expires_at: string | null; role_id: number | null;
  role_name: string | null; managed: boolean; menu_count?: number; overrides?: Grants; staff_id: number | null;
  service_categories?: string[] | null; is_superadmin: boolean;
  data_scope?: DataScope; legacy_areas?: string[]; migration_suggestion?: Grants;
};
type Group = { label: string; items: { label: string; path: string }[] };
type Directory = { accounts: Account[]; roles: Role[]; groups: Group[]; actions: Record<string, string[]>;
  departments: { id: number; name: string }[] };
type Action = { path: string; method: string; body?: unknown };
type Enrollment = { id: number; token: string; initial_password: string | null; expires_in: number };
type Audit = { events: { action: string; created_at: string; actor_id: number }[];
  changes: { action: string; created_at: string; actor_id: number; changes: unknown; reason?: string }[] };
const endpoint = "/admin/security/directory";
const button = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold";
const input = "w-full rounded-lg border border-slate-300 p-2 text-sm";
const actions: Record<string, string> = { read: "메뉴 조회", detail: "보호 상세", create: "등록", update: "수정",
  delete: "삭제", approve: "승인·반려", upload: "업로드", download: "다운로드" };
const categories = { care: "돌봄", home_visit: "방문진료", home_nursing: "방문간호", clinic: "의원 내원" };
const formatDate = (value: string | null) => value ? value.replace("T", " ").slice(0, 16) : "—";

function AccessGrid({ directory, value, onChange }: { directory: Directory; value: Grants; onChange: (next: Grants) => void }) {
  const menus = directory.groups.flatMap((group) => group.items);
  const enabled = menus.filter((menu) => value[menu.path]?.read);
  return <div className="space-y-3">
    <div className="flex flex-wrap justify-between gap-2">
      <p role="status" className="text-sm">선택된 메뉴 {enabled.length}개</p>
      <button type="button" className={button} onClick={() => onChange({})}>권한 초기화</button>
    </div>
    {directory.groups.map((group) => {
      const available = group.items.filter((menu) => directory.actions[menu.path]);
      if (!available.length) return null;
      return <fieldset key={group.label} className="rounded border p-3">
        <legend className="px-1 text-sm font-semibold">{group.label}</legend>
        <div className="mb-2 flex gap-2 text-xs">
          <button type="button" onClick={() => onChange({ ...value, ...Object.fromEntries(available.map(({ path }) => [path, { ...value[path], read: true }])) })}>메뉴 전체 선택</button>
          <button type="button" onClick={() => onChange({ ...value, ...Object.fromEntries(available.map(({ path }) => [path, {}])) })}>전체 해제</button>
        </div>
        {available.map((menu) => <div key={menu.path} className="border-t py-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <strong className="min-w-28">{menu.label}</strong>
            {directory.actions[menu.path].map((action) => <label key={action} className="inline-flex items-center gap-1">
              <input aria-label={`${menu.label} ${actions[action]}`} type="checkbox" checked={Boolean(value[menu.path]?.[action])}
                disabled={action !== "read" && !value[menu.path]?.read} onChange={(event) => {
                  const checked = event.target.checked;
                  onChange({ ...value, [menu.path]: action === "read" && !checked ? {} : { ...value[menu.path], [action]: checked } });
                }} />{actions[action]}
            </label>)}
          </div>
        </div>)}
      </fieldset>;
    })}
    <details className="rounded border p-3 text-sm"><summary>관리자 메뉴 미리보기</summary>
      {enabled.length ? <p className="mt-2">{enabled.map((item) => item.label).join(" · ")}</p> : <p className="mt-2">허용된 메뉴가 없습니다.</p>}
    </details>
  </div>;
}

function AccountEditor({ directory, account, staff, onSave }: { directory: Directory; account?: Account;
  staff: { id: number; name: string }[]; onSave: (action: Action) => void }) {
  const [roleID, setRoleID] = useState(account?.role_id ?? 0);
  const role = directory.roles.find((row) => row.id === roleID);
  const [value, setValue] = useState<Grants>(() => Object.fromEntries(Object.keys(directory.actions).map((menu) =>
    [menu, { ...role?.permissions[menu], ...account?.overrides?.[menu] }])));
  const [inheritRole, setInheritRole] = useState(Boolean(account?.role_id));
  const [preserveExistingOverrides, setPreserveExistingOverrides] = useState(true);
  const [global, setGlobal] = useState(account?.service_categories === null);
  const [allDepartments, setAllDepartments] = useState(account?.data_scope?.department_ids === null);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const targetIds = (field: string) => String(fields.get(field) ?? "").split(/[,\s]+/).filter(Boolean).map(Number);
    const dataScope: DataScope = {
      department_ids: allDepartments ? null : fields.getAll("departments").map(Number),
      staff_ids: fields.has("all-staff") ? null : fields.getAll("scope-staff").map(Number),
      request_ids: fields.has("all-requests") ? null : targetIds("requests"),
      personal: fields.has("personal"), financial: fields.has("financial"), member_records: fields.has("member-records"),
    };
    const overrides = Object.fromEntries(Object.entries(directory.actions).map(([menu, choices]) => {
      const selected = choices.map((action) => [action, Boolean(value[menu]?.read && value[menu]?.[action])] as const);
      return [menu, Object.fromEntries(selected.filter(([action, granted]) =>
        !inheritRole || (preserveExistingOverrides && Object.hasOwn(account?.overrides?.[menu] ?? {}, action))
        || granted !== Boolean(role?.permissions[menu]?.read && role?.permissions[menu]?.[action])))];
    }));
    const body = { name: fields.get("name"), department: fields.get("department"), duties: fields.get("duties"),
      role_id: roleID || null, staff_id: Number(fields.get("staff")) || null, overrides,
      service_categories: global ? null : fields.getAll("categories"), enabled: fields.has("enabled"),
      data_scope: dataScope, reason: fields.get("reason") };
    onSave(account ? { path: `/${account.id}`, method: "PUT", body } : { path: "", method: "POST",
      body: { ...body, identifier: fields.get("identifier"), password: fields.get("password") || undefined } });
  }
  return <form className="grid gap-3" onSubmit={save}>
    <div className="grid gap-3 sm:grid-cols-2">
      {!account && <>
        <label>관리자 ID<input name="identifier" className={input} autoComplete="off" minLength={3} required /></label>
        <label>초기 비밀번호<input name="password" className={input} type="password" autoComplete="new-password" minLength={12} placeholder="비워두면 자동 생성" /></label>
      </>}
      <label>이름<input name="name" className={input} defaultValue={account?.name} maxLength={100} required /></label>
      <label>부서<input name="department" className={input} defaultValue={account?.department} maxLength={100} required /></label>
      <label>역할<select className={input} value={roleID} onChange={(event) => { setRoleID(Number(event.target.value)); setInheritRole(false); }}>
        <option value={0}>개별 권한만 설정</option>{directory.roles.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>
      <label>서비스 담당자<select name="staff" className={input} defaultValue={account?.staff_id ?? ""}>
        <option value="">연결하지 않음</option>{staff.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
      </select></label>
    </div>
    <label>담당 업무<textarea name="duties" className={input} maxLength={300} defaultValue={account?.duties} /></label>
    {account && !account.managed && <section className="grid gap-2 rounded border p-3 text-sm">
      <p>기존 권한 {account.legacy_areas?.join(" · ") || "없음"} · 기존 ID와 업무 이력 유지</p>
      <button type="button" className={button} onClick={() => {
        setRoleID(0); setInheritRole(false); setValue(account.migration_suggestion ?? {});
      }}>기존 권한의 조회 메뉴 불러오기</button>
    </section>}
    <label><input type="checkbox" name="enabled" defaultChecked={account?.activate_on_enrollment ?? account?.enabled ?? true} /> OTP 등록 후 계정 활성화</label>
    <fieldset className="space-x-3"><legend className="text-sm font-semibold">서비스 데이터 범위</legend>
      <label><input type="checkbox" checked={global} onChange={(event) => setGlobal(event.target.checked)} />전체 서비스</label>
      {Object.entries(categories).map(([kind, label]) => <label key={kind}><input type="checkbox" name="categories" value={kind} disabled={global}
        defaultChecked={account?.service_categories?.includes(kind)} />{label}</label>)}
    </fieldset>
    <fieldset className="grid gap-2 rounded border p-3 text-sm">
      <legend className="px-1 font-semibold">부서 및 업무 대상</legend>
      <label><input type="checkbox" checked={allDepartments} onChange={(event) => setAllDepartments(event.target.checked)} /> 전체 부서와 미분류 업무</label>
      <div className="flex flex-wrap gap-3">
        {directory.departments.map((item) => <label key={item.id}><input type="checkbox" name="departments" value={item.id}
          disabled={allDepartments} defaultChecked={account?.data_scope?.department_ids?.includes(item.id)} /> {item.name}</label>)}
      </div>
      <label><input type="checkbox" name="all-staff" defaultChecked={account?.data_scope?.staff_ids === null} /> 허용 범위 내 전체 담당자와 미배정 업무</label>
      <label>허용 담당자 <select multiple name="scope-staff" className={input} defaultValue={account?.data_scope?.staff_ids?.map(String) ?? []}>
        {staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select></label>
      <label><input type="checkbox" name="all-requests" defaultChecked={account?.data_scope?.request_ids === null} /> 허용 범위 내 모든 서비스 요청</label>
      <label>지정 서비스 요청 ID<input name="requests" className={input} pattern="[0-9,\s]*"
        defaultValue={account?.data_scope?.request_ids?.join(", ")} placeholder="예 12, 25" /></label>
      <label><input type="checkbox" name="member-records" defaultChecked={account?.data_scope?.member_records} /> 조합원 업무 데이터</label>
      <label><input type="checkbox" name="personal" defaultChecked={account?.data_scope?.personal} /> 보호 개인정보 열람</label>
      <label><input type="checkbox" name="financial" defaultChecked={account?.data_scope?.financial} /> 금융정보 열람 및 허용된 금융 업무</label>
    </fieldset>
    <button type="button" className={button} disabled={!role} onClick={() => {
      setValue(role?.permissions ?? {}); setInheritRole(true); setPreserveExistingOverrides(false);
    }}>역할 기본 권한 적용</button>
    <AccessGrid directory={directory} value={value} onChange={setValue} />
    <label>변경 사유<input name="reason" className={input} maxLength={100} required /></label>
    <button className={button} type="submit">저장하고 재인증</button>
  </form>;
}

function RoleEditor({ directory, onSave }: { directory: Directory; onSave: (action: Action) => void }) {
  const [role, setRole] = useState<Role>();
  const [rules, setRules] = useState<Grants>({});
  return <form className="grid gap-3" onSubmit={(event) => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    onSave({ path: role ? `/roles/${role.id}` : "/roles", method: role ? "PUT" : "POST", body: { name, permissions: rules } });
  }}>
    <label>편집할 역할<select className={input} value={role?.id ?? 0} onChange={(event) => {
      const selected = directory.roles.find((item) => item.id === Number(event.target.value));
      setRole(selected); setRules(selected?.permissions ?? {});
    }}><option value={0}>새 역할</option>{directory.roles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label>역할 이름<input key={role?.id ?? 0} name="name" className={input} defaultValue={role?.name} maxLength={80} required /></label>
    <AccessGrid directory={directory} value={rules} onChange={setRules} />
    <button type="submit" className={button}>역할 저장</button>
  </form>;
}

function DepartmentEditor({ directory, onSave }: { directory: Directory; onSave: (action: Action) => void }) {
  return <div className="space-y-5">
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      onSave({ path: "/departments", method: "POST", body: Object.fromEntries(fields) });
    }}>
      <label>새 부서 이름<input className={input} name="name" maxLength={80} required /></label>
      <label>등록 사유<input className={input} name="reason" maxLength={100} required /></label>
      <button type="submit" className={button}>부서 등록</button>
    </form>
    {directory.departments.length > 0 && <form className="grid gap-3 border-t pt-4" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      onSave({ path: `/departments/classify/${fields.get("kind")}/${encodeURIComponent(String(fields.get("id")).trim().toUpperCase())}`, method: "PUT",
        body: { department_id: Number(fields.get("department")), reason: fields.get("reason") } });
    }}>
      <label>미분류 데이터 종류<select className={input} name="kind">
        <option value="service">서비스 요청</option><option value="staff">담당자</option><option value="application">조합원 신청</option>
        <option value="member">통합 조합원</option><option value="bank">은행 거래</option>
      </select></label>
      <label>접수번호·조합원 번호 또는 기록 ID<input className={input} name="id" required /></label>
      <label>부서<select className={input} name="department">
        {directory.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>분류 근거<input className={input} name="reason" maxLength={100} required /></label>
      <button type="submit" className={button}>부서로 처음 분류하기</button>
    </form>}
  </div>;
}

export function ManagedAdministrators() {
  const [directory, setDirectory] = useState<Directory>();
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState("");
  const [staff, setStaff] = useState<{ id: number; name: string }[]>([]);
  const [editor, setEditor] = useState<"new" | "roles" | "departments" | Account>();
  const [recovery, setRecovery] = useState<Account>();
  const [action, setAction] = useState<Action>();
  const [issued, setIssued] = useState<Enrollment>();
  const [audit, setAudit] = useState<Audit>();
  const [query, setQuery] = useState("");

  async function load() {
    const { data } = await requestJson<Directory>(endpoint, {}, PHASE1_API_BASE_URL);
    setDirectory(data);
  }
  useEffect(() => {
    void load().catch((failure: unknown) => {
      if (failure instanceof ApiError && (failure.status === 403 || failure.status === 404)) setFallback(true);
      else setError(failure instanceof Error ? failure.message : "관리자 계정을 불러오지 못했습니다.");
    });
    void requestJson<typeof staff>("/admin/security/service-staff", {}, PHASE1_API_BASE_URL)
      .then(({ data }) => setStaff(data)).catch(() => undefined);
  }, []);
  if (fallback) return <LocalPermissionsPanel />;
  if (!directory) return <p role={error ? "alert" : "status"}>{error || "관리자 계정을 불러오는 중…"}</p>;
  const enrollmentTarget = issued && directory.accounts.find((account) => account.id === issued.id);
  const filtered = directory.accounts.filter((account) => [account.name, account.identifier, account.department, account.role_name]
    .some((value) => value?.toLowerCase().includes(query.toLowerCase())));

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="mr-auto text-xl font-bold">계정 및 권한</h1>
      <input type="search" aria-label="관리자 검색" placeholder="이름, ID 또는 부서" className="rounded border px-3 py-2 text-sm"
        value={query} onChange={(event) => setQuery(event.target.value)} />
      <button className={button} onClick={() => setEditor("roles")}>역할 관리</button>
      <button className={button} onClick={() => setEditor("departments")}>부서 관리</button>
      <button className={button} onClick={() => setEditor("new")}>관리자 생성</button>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full text-left text-sm">
        <thead><tr>{["관리자", "부서 / 역할", "메뉴", "OTP / 상태", "마지막 로그인", "생성일", "관리"].map((label) => <th key={label} className="p-3">{label}</th>)}</tr></thead>
        <tbody>{filtered.map((account) => <tr key={account.id} className="border-t">
          <td className="p-3"><strong>{account.name || account.identifier}</strong>{account.name && <div>{account.identifier}</div>}</td>
          <td className="p-3">{account.department || "—"} / {account.is_superadmin ? "슈퍼관리자" : account.role_name ?? "—"}</td>
          <td className="p-3">{account.menu_count ?? "—"}</td><td className="p-3">{account.otp_registered ? "등록" : "미등록"} / {account.enabled ? "활성" : "비활성"}</td>
          <td className="p-3">{formatDate(account.last_login)}</td><td className="p-3">{formatDate(account.created_at)}</td>
          <td className="p-3"><div className="flex flex-wrap gap-1">{!account.is_superadmin &&
            <button className={button} onClick={() => setEditor(account)}>{account.managed ? "수정" : "개별 권한 설정"}</button>}
          {account.managed && <>
            <button className={button} onClick={() => setRecovery(account)}>비밀번호·OTP 재발급</button>
            <button className={button} onClick={() => setAction({ path: `/${account.id}/logout`, method: "POST" })}>강제 로그아웃</button>
          </>}
            <button className={button} onClick={() => void requestJson<Audit>(`${endpoint}/${account.id}/audit`, {}, PHASE1_API_BASE_URL)
              .then(({ data }) => setAudit(data)).catch((failure: Error) => setError(failure.message))}>감사 기록</button>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>
    {editor && <Dialog open onOpenChange={(open) => { if (!open) setEditor(undefined); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
      <DialogTitle>{editor === "new" ? "관리자 생성" : editor === "roles" ? "역할 관리" : editor === "departments" ? "부서 관리" : "관리자 수정"}</DialogTitle>
      <DialogDescription>메뉴와 세부 행위는 개인별로 설정할 수 있습니다.</DialogDescription>
      {editor === "roles" ? <RoleEditor directory={directory} onSave={setAction} /> :
        editor === "departments" ? <DepartmentEditor directory={directory} onSave={setAction} /> :
        <AccountEditor directory={directory} account={editor === "new" ? undefined : editor} staff={staff} onSave={setAction} />}
    </DialogContent></Dialog>}
    {recovery && <Dialog open onOpenChange={(open) => { if (!open) setRecovery(undefined); }}><DialogContent>
      <DialogTitle>비밀번호·OTP 재발급</DialogTitle><DialogDescription>{recovery.name} · {recovery.identifier} · {recovery.department} · {recovery.role_name}</DialogDescription>
      <p className="text-sm">기존 OTP와 세션을 폐기합니다. 등록 상태 {recovery.otp_registered ? "등록 완료" : "미등록"} · 최근 발급 {formatDate(recovery.issued_at)}</p>
      <form className="grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setAction({ path: `/${recovery.id}/recovery`, method: "POST", body: { reason: fields.get("reason"), password: fields.get("password") || undefined } });
      }}>
        <label>재발급 사유<input className={input} name="reason" maxLength={100} required /></label>
        <label>새 초기 비밀번호<input className={input} type="password" name="password" autoComplete="new-password" minLength={12} placeholder="비워두면 자동 생성" /></label>
        <button type="submit" className={button}>재인증하고 발급</button>
      </form>
    </DialogContent></Dialog>}
    {action && <AdminReverifyDialog purpose="accounts" onClose={() => setAction(undefined)} onVerified={async (proof) => {
      const { data } = await requestJson<Enrollment | null>(endpoint + action.path, {
        method: action.method, headers: { "X-Admin-Reverify": proof }, body: action.body === undefined ? undefined : JSON.stringify(action.body),
      }, PHASE1_API_BASE_URL);
      if (data?.token) setIssued(data);
      setEditor(undefined); setRecovery(undefined);
      await load();
    }} />}
    {issued && <Dialog open onOpenChange={(open) => { if (!open) setIssued(undefined); }}><DialogContent>
      <DialogTitle>개인 OTP 등록 링크</DialogTitle>
      <DialogDescription>대상자에게 등록 링크와 초기 비밀번호를 별도로 전달해 주세요. 링크는 발급 후 15분간 유효합니다.</DialogDescription>
      {enrollmentTarget && <p className="text-sm">{enrollmentTarget.name} · {enrollmentTarget.identifier} · {enrollmentTarget.department}</p>}
      <output className="select-all break-all rounded bg-slate-100 p-3 text-sm">{`${window.location.origin}/#/login?admin=1&enroll=${issued.token}`}</output>
      {issued.initial_password && <p className="text-sm">자동 발급 비밀번호 <output className="select-all font-mono">{issued.initial_password}</output></p>}
    </DialogContent></Dialog>}
    {audit && <Dialog open onOpenChange={(open) => { if (!open) setAudit(undefined); }}><DialogContent className="max-h-[85vh] overflow-y-auto">
      <DialogTitle>관리자 감사 기록</DialogTitle><DialogDescription>수행자, 행위와 변경 내역</DialogDescription>
      {audit.events.map((event, i) => <p className="text-sm" key={i}>{formatDate(event.created_at)} · #{event.actor_id} · {event.action}</p>)}
      {audit.changes.map((entry, i) => <details key={i}><summary>{formatDate(entry.created_at)} · #{entry.actor_id} · {entry.action}</summary>
        {entry.reason && <p className="text-sm">{entry.reason}</p>}
        <pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(entry.changes, null, 2)}</pre></details>)}
    </DialogContent></Dialog>}
  </section>;
}
