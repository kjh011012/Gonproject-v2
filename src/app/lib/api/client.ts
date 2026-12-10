export interface ApiErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  data: T;
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  } | null;
  error: ApiErrorBody | null;
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL.replace(/\/$/, "");
export const PHASE1_API_BASE_URL = (import.meta.env.VITE_PHASE1_API_BASE_URL || API_BASE_URL).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export const ADMIN_SESSION_ENDED = "gondolbom:admin-session-ended";

export async function requestJson<T>(path: string, init: RequestInit = {}, base = API_BASE_URL): Promise<ApiResponse<T>> {
  const headers = new Headers(init.headers);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  const isAdmin = path.startsWith("/admin/");
  let response: Response;

  try {
    response = await fetch(`${base}${path}`, {
      ...init,
      headers,
      credentials: isAdmin ? "include" : "omit",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", 0);
  }

  if (base === PHASE1_API_BASE_URL && (response.status === 401 || response.status === 403)
      && /^\/admin\/(notices|events|media-docs|coop-stories|uploads|page-visibility)(?:[/?]|$)/.test(path)) {
    window.dispatchEvent(new Event(ADMIN_SESSION_ENDED));
  }

  const body = await response.json().catch(() => null) as ApiResponse<T> | null;
  if (!response.ok || !body || body.error || !("data" in body)) {
    throw new ApiError(body?.error?.message || `서버 요청을 처리할 수 없습니다. (${response.status})`, response.status);
  }
  return body;
}

export const apiGet = <T,>(path: string) => requestJson<T>(path);
export const apiPost = <T,>(path: string, payload?: unknown) =>
  requestJson<T>(path, { method: "POST", body: JSON.stringify(payload) });
export const apiPatch = <T,>(path: string, payload?: unknown) =>
  requestJson<T>(path, { method: "PATCH", body: JSON.stringify(payload) });
export const apiPut = <T,>(path: string, payload?: unknown) =>
  requestJson<T>(path, { method: "PUT", body: JSON.stringify(payload) });
export const apiDelete = <T,>(path: string) => requestJson<T>(path, { method: "DELETE" });
