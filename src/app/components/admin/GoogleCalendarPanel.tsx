import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
import { useSearchParams } from "react-router";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { AdminModal } from "./AdminModal";
import { useAdminAction } from "../layouts/AdminLayout";

type Account = { id: number; email: string; authorizedAt: string };
type Connection = { configured: boolean; defaultEmail: string; accounts: Account[]; activeId: number | null; otpVerified: boolean };
type GoogleEvent = { id: string; title: string; start: string | null; end: string | null };
const root = "/admin/calendar/google";
const input = "min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const button = "min-h-10 rounded-lg bg-[#1F6B78] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const messages: Record<string, string> = {
  connected: "Google Calendar 계정을 연결했습니다.",
  expired: "연결 요청이 만료되었습니다. 다시 시도해 주세요.",
  cancelled: "Google 계정 승인이 취소되었습니다.",
  permissions: "Google Calendar 일정 읽기 권한을 허용해 주세요.",
  account: "입력한 이메일과 Google에서 승인한 계정이 다릅니다.",
  failed: "Google Calendar 연결을 완료하지 못했습니다. 연동 설정과 승인을 확인해 주세요.",
};

function read<T>(path: string) {
  return requestJson<T>(root + path, {}, PHASE1_API_BASE_URL);
}

function write<T>(path: string, payload: unknown) {
  return requestJson<T>(root + path, { method: "POST", body: JSON.stringify(payload) }, PHASE1_API_BASE_URL);
}

function timeText(value: string | null) {
  if (!value) return "";
  if (value.length === 10) return value;
  const instant = new Date(value);
  return Number.isNaN(instant.getTime()) ? value : instant.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function GoogleCalendarPanel({ view, date }: { view: string; date: string }) {
  const canManageConnection = useAdminAction("/admin/calendar", "update");
  const [query, setQuery] = useSearchParams();
  const callback = query.get("google") ?? "";
  const [notice, setNotice] = useState(messages[callback] ?? "");
  const [account, setAccount] = useState<Connection | null>(null);
  const [revision, setRevision] = useState(0);
  const [opening, setOpening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState("new");
  const [failure, setFailure] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [eventError, setEventError] = useState("");
  const [events, setEvents] = useState<GoogleEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const current = account?.accounts.find(({ id }) => id === account.activeId);
  const activeId = account?.activeId;
  const configured = account?.configured;

  useEffect(() => {
    if (!callback) return;
    const filtered = new URLSearchParams(query);
    filtered.delete("google");
    setQuery(filtered, { replace: true });
  }, [callback, query, setQuery]);

  useEffect(() => {
    let active = true;
    setConnectionError("");
    read<Connection>("").then(({ data }) => { if (active) setAccount(data); })
      .catch((error: Error) => { if (active) setConnectionError(error.message); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    setEvents([]);
    setTruncated(false);
    setEventError("");
    if (!activeId || !configured || !date) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    read<{ events: GoogleEvent[]; truncated: boolean }>(`/events?${new URLSearchParams({ view, target_date: date })}`)
      .then(({ data }) => { if (active) { setEvents(data.events); setTruncated(data.truncated); } })
      .catch((error: Error) => { if (active) setEventError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [activeId, configured, view, date, revision]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { admin_email: String(form.get("admin_email")).trim(), password: String(form.get("password")) };
    setBusy(true);
    setFailure("");
    try {
      if (choice === "new") {
        const { data } = await write<{ url: string }>("/connect", { ...credentials, email: String(form.get("email")).trim() });
        window.location.assign(data.url);
        return;
      }
      const response = await write<{ activeId: number }>(`/connections/${choice}/activate`, credentials);
      setAccount((previous) => previous && { ...previous, activeId: response.data.activeId });
      setNotice("Google Calendar 연결 계정을 변경했습니다.");
      setRevision((previous) => previous + 1);
      setOpening(false);
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 font-semibold text-slate-900"><CalendarDays size={17} aria-hidden="true" /> Google Calendar</h2>
        <p className="mt-1 text-sm text-slate-600">{current ? `연동 계정 · ${current.email}` : `기본 연결 예정 계정 · ${account?.defaultEmail ?? "gondolbom@gmail.com"}`}</p>
      </div>
      {canManageConnection && <button type="button" disabled={!account?.configured || !account.otpVerified} className={`${input} disabled:opacity-50`}
        onClick={() => { setChoice("new"); setFailure(""); setNotice(""); setOpening(true); }}>연동계정 변경</button>}
    </header>
    {account && !account.configured && <p className="text-sm text-slate-600">Google OAuth 서버 설정을 완료하면 연결할 수 있습니다.</p>}
    {account && account.configured && !account.otpVerified && <p className="text-sm text-slate-600">OTP로 다시 로그인하면 계정을 연결하고 일정을 볼 수 있습니다.</p>}
    {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
    {connectionError && <p role="alert" className="text-sm text-red-700">{connectionError}</p>}
    {eventError && <p role="alert" className="text-sm text-red-700">{eventError}</p>}
    {loading && <p role="status" className="text-sm text-slate-500">Google 일정을 불러오는 중…</p>}
    {current && !loading && !eventError && !events.length && <p className="text-sm text-slate-500">조회 기간에 Google 일정이 없습니다.</p>}
    {events.length > 0 && <ul className="divide-y divide-slate-100 text-sm">
      {events.map(({ id, title, start, end }) => <li key={id} className="flex flex-wrap gap-x-4 gap-y-1 py-2.5">
        <span className="text-slate-500">{timeText(start)}{end && start?.length !== 10 ? ` ~ ${timeText(end)}` : ""}</span>
        <span className="break-words font-medium text-slate-800">{title}</span>
      </li>)}
    </ul>}
    {truncated && <p className="text-sm text-slate-600">일정이 많습니다. 더 짧은 조회 기간을 선택해 주세요.</p>}
    <AdminModal open={opening} onClose={() => { if (!busy) setOpening(false); }} title="연동계정 변경" keyboardDialog>
      <form className="space-y-3 text-sm" onSubmit={save}>
        <label className="grid gap-1">연결 계정<select className={input} value={choice} onChange={(event) => setChoice(event.target.value)}>
          <option value="new">새 계정 연결 또는 다시 승인</option>
          {account?.accounts.map((entry) => <option key={entry.id} value={entry.id}>{entry.email}{entry.id === activeId ? " (현재 연결)" : ""}</option>)}
        </select></label>
        {choice === "new" && <label className="grid gap-1">Google 계정 이메일<input className={input} name="email" type="email" required defaultValue={account?.defaultEmail} /></label>}
        <label className="grid gap-1">관리자 아이디<input className={input} name="admin_email" type="email" autoComplete="username" maxLength={254} required /></label>
        <label className="grid gap-1">관리자 비밀번호<input className={input} name="password" type="password" autoComplete="current-password" required /></label>
        {failure && <p role="alert" className="text-red-700">{failure}</p>}
        <button className={button} disabled={busy}>{choice === "new" ? "저장하고 Google 승인" : "저장하고 계정 전환"}</button>
      </form>
    </AdminModal>
  </section>;
}
