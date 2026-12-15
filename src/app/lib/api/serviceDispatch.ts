import { PHASE1_API_BASE_URL, requestJson } from "./client";

export const serviceCategories = {
  care: "돌봄",
  "home-visit": "방문진료",
  "home-nursing": "방문간호",
  clinic: "의원 내원",
} as const;
export type ServiceCategory = keyof typeof serviceCategories;
export function serviceDispatchPath(category: string, id: number) {
  return `/admin/services/${category.replaceAll("_", "-")}?request=${id}`;
}

export const workStatuses: Record<string, string> = {
  received: "접수", needs_info: "추가 확인", waiting_schedule: "재배정·일정 대기",
  awaiting_acceptance: "수락 대기", scheduled: "수락 · 일정 확정", in_progress: "진행 중",
  completed: "완료", cancelled_admin: "취소", cancelled_user: "취소",
  pending: "수락 대기", accepted: "수락", declined: "거절", revoked: "회수", expired: "만료",
};
export type ServiceRow = {
  id: number; requestNo: string; applicantName: string; applicantPhone: string; serviceTitle: string;
  requestedDate: string | null; requestedTimeSlot: string | null; region: string | null;
  customerNote: string | null; status: string; scheduledStart: string | null; scheduledEnd: string | null;
};
export type Candidate = {
  id: number; name: string; available: boolean; reason: string | null; canText: boolean; phoneLast4: string | null;
};
export type Dispatch = { id: number; staffName: string; status: string; delivery: string; canRenew: boolean; createdAt: string; updatedAt: string };
export type Delivery = { id: number; delivery: string; message: string; link: string };
export type StaffTask = { service: string; start: string | null; end: string | null; status: string; actions: string[] };

export function serviceRequest<T>(path: string, payload?: unknown) {
  return requestJson<T>(path, payload === undefined ? {} : { method: "POST", body: JSON.stringify(payload) }, PHASE1_API_BASE_URL);
}

export function seoulTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
