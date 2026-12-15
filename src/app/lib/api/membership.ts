import { PHASE1_API_BASE_URL, requestJson } from "./client";

export const membershipKinds = {
  join: "조합원 가입",
  increase: "출자금 증좌",
  withdraw: "조합원 탈퇴·환급",
} as const;
export type MembershipKind = keyof typeof membershipKinds;

export const membershipStatuses: Record<string, string> = {
  received: "접수 완료",
  awaiting_payment: "입금 확인 대기",
  payment_confirmed: "입금 확인",
  under_review: "탈퇴 심사 중",
  approved: "탈퇴 승인 · 환급 처리 대기",
  completed: "처리 완료",
  rejected: "반려",
};

export type MembershipReceipt = {
  receipt: string;
  kind: MembershipKind;
  created_at: string;
  receipt_sms_status?: "pending" | "accepted" | "failed" | "unknown" | "unavailable";
};

export type MembershipApplicationListItem = MembershipReceipt & { status: string; applicant_name: string };
export type MembershipApplicationDetail = MembershipReceipt & {
  status: string;
  updated_at: string;
  details: Record<string, string | number | boolean | string[] | null>;
  consent_version: string;
  approved_amount: number | null;
  history: { status: string; note: string; created_at: string }[];
  member: { member_no: string; share_balance: number | null } | null;
  actions: string[];
};

export type RegisteredMember = {
  id: number | string;
  member_no: string;
  display_name: string;
  phone: string | null;
  member_type: "individual" | "organization";
  status: "active" | "withdrawal_pending" | "withdrawn";
  share_balance: number | null;
  joined_at: string | null;
  method?: "online" | "manual" | "excel" | "legacy";
};

export type ShareMovement = {
  event_id?: string; adjustment?: boolean;
  receipt: string; kind: MembershipKind; member_no: string; display_name: string;
  change_amount: number; refunded_amount: number; created_at: string;
};
export type LedgerIntegrity = {
  state: "unposted" | "consistent" | "review";
  ledger_balance: number | null;
  account_balance: number | null;
  movements: number;
  reversals: number;
  evidence_mismatches: number;
};

function request<T>(path: string, payload?: unknown, method = "POST", proof?: string) {
  return requestJson<T>(path, payload === undefined ? {} : { method, body: JSON.stringify(payload), headers: proof ? { "X-Admin-Reverify": proof } : undefined }, PHASE1_API_BASE_URL);
}

export type RegistrationReview = {
  candidates: { ref: string; fields: string[]; blocking: boolean }[];
  blocked: boolean; total: number; review: string;
};

function protectedSearch<T>(route: string, query: URLSearchParams, filters: string[], singleKind = false) {
  if (!import.meta.env.VITE_PHASE1_API_BASE_URL) return request<T>(`${route}?${query}`);
  const fields: Record<string, unknown> = { q: query.get("q") ?? "", page: Number(query.get("page") ?? 1) };
  if (singleKind) fields.kind = query.get("kind");
  for (const key of filters) fields[key] = query.getAll(key);
  return request<T>(`${route}/search`, fields);
}

export const membershipApi = {
  registryAvailable: () => request<{ manual: boolean }>("/admin/membership/registry/capabilities"),
  reviewRegistration: (receipt: string) => request<RegistrationReview>(`/admin/membership/applications/${receipt}/registration-review`),
  reviewManual: (profile: unknown) => request<RegistrationReview>("/admin/membership/registry/review", profile),
  registerManual: (payload: unknown) => request<{ member_no: string }>("/admin/membership/registry", payload),
  policy: () => request<{ version: string; application_form_version?: string; withdrawal_form_version?: string; join_minimum: number; reduced_join_minimum: number; accepting: boolean; receipt_sms_available?: boolean }>("/public/membership/policy"),
  submit: (payload: unknown) => request<MembershipReceipt>("/public/membership/applications", payload),
  applications: (query: URLSearchParams) => protectedSearch<MembershipApplicationListItem[]>("/admin/membership/applications", query, ["status"], true),
  members: (query: URLSearchParams) => protectedSearch<RegisteredMember[]>("/admin/membership/members", query, ["status", "method"]),
  reverseDeposit: (receipt: string, reason: string, proof?: string) => request<{ id: string; reused: boolean }>(
    "/admin/membership/finance/reversals", { receipt, reason, confirmed: true }, "POST", proof,
  ),
  shareMovements: (query: URLSearchParams) => protectedSearch<ShareMovement[]>("/admin/membership/share-movements", query, ["kind"]),
  ledgerIntegrity: (number: string) => request<LedgerIntegrity>(
    `/admin/membership/finance/ledger-integrity/${encodeURIComponent(number)}`,
  ),
  detail: (receipt: string) => request<MembershipApplicationDetail>(`/admin/membership/applications/${receipt}`),
  transition: (receipt: string, payload: unknown, proof?: string) => request<MembershipApplicationDetail>(`/admin/membership/applications/${receipt}`, payload, "PATCH", proof),
};

export const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
export const dateLabel = (value: string) => new Date(`${value.replace(" ", "T")}Z`).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });

export type ContributionCategory = "join" | "increase" | "full" | "partial" | "donate";
export type ContributionApplication = MembershipApplicationListItem & {
  requested_amount: number | null;
  requested_refund: number | null;
  approved_amount: number | null;
  allocated?: number;
  shortfall?: number;
};
export type BankTransfer = {
  department_id?: number | null;
  id: number;
  name: string;
  trade_date: string;
  direction: "deposit" | "refund";
  amount: number;
  receipt: string | null;
  matched_at: string | null;
  allocated?: number;
  unallocated?: number;
  candidates: { receipt: string; kind: MembershipKind; expected_amount: number; status: string }[];
};
export type BlacklistEntry = {
  member_no: string;
  display_name: string;
  active: boolean;
  reason: string;
  updated_at: string;
  administrator: string;
};
export type MembershipSummary = {
  pending: Partial<Record<MembershipKind, number>>;
  active: number | null;
  unmatched: number | null;
  stages: { kind: MembershipKind; status: string; total: number }[];
  recent: { kind: MembershipKind; status: string; created_at: string }[];
  monthly: { month: string; received: number; completed: number }[];
};

const operationsBase = "/admin/membership";
export const membershipOperations = {
  summary: () => request<MembershipSummary>(
    `${operationsBase}/operation-summary`,
  ),
  financeApplications: (query: URLSearchParams) =>
    request<{ rows: ContributionApplication[]; before: number | null }>(
      `${operationsBase}/finance/applications?${query}`,
    ),
  transfers: (query: URLSearchParams) => request<BankTransfer[]>(`${operationsBase}/finance/transfers?${query}`),
  importTransfers: (file: File) => requestJson<{ inserted: number; duplicates: number }>(
    `${operationsBase}/finance/import/${file.name.split(".").pop()?.toLowerCase()}`,
    { method: "POST", body: file }, PHASE1_API_BASE_URL,
  ),
  allocations: (id: number) => request<{ unallocated: number; rows: { id: string; receipt: string; amount: number }[] }>(
    `${operationsBase}/finance/transfers/${id}/allocations`,
  ),
  allocate: (id: number, receipt: string, amount: number, requestKey: string, proof?: string) =>
    request<{ unallocated: number; shortfall: number; application_state: string }>(
      `${operationsBase}/finance/transfers/${id}/allocations`,
      { receipt, amount, request_key: requestKey, confirmed: true }, "POST", proof,
    ),
  cancelAllocation: (id: string, reason: string) =>
    request(`${operationsBase}/finance/allocations/${id}/cancel`, { reason }),
  match: (id: number, receipt: string, proof?: string) => request<unknown>(`${operationsBase}/finance/transfers/${id}/match`, { receipt }, "POST", proof),
  blacklist: (query: URLSearchParams) =>
    import.meta.env.VITE_PHASE1_API_BASE_URL
      ? request<BlacklistEntry[]>(`${operationsBase}/blacklist/search`, {
          q: query.get("q") ?? "", page: Number(query.get("page") ?? 1),
          active: query.getAll("active").map((value) => value === "true"),
        })
      : request<BlacklistEntry[]>(`${operationsBase}/blacklist?${query}`),
  changeBlacklist: (number: string, active: boolean, reason: string) =>
    request<unknown>(`${operationsBase}/blacklist/${encodeURIComponent(number)}`, { active, reason }, "PUT"),
};
