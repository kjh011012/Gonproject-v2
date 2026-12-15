import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Ban, CalendarDays, ChevronRight, Coins, Megaphone, ScrollText, UserMinus, UserPlus, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dateLabel, membershipOperations, membershipStatuses, type MembershipSummary } from "../../lib/api/membership";
import { useAdminAction } from "../../components/layouts/AdminLayout";

const applications = {
  join: { title: "가입 신청", path: "/admin/applications", icon: UserPlus, tone: "bg-sky-50 text-sky-800" },
  increase: { title: "증좌 요청", path: "/admin/increases", icon: Coins, tone: "bg-amber-50 text-amber-800" },
  withdraw: { title: "탈퇴 신청", path: "/admin/withdrawals", icon: UserMinus, tone: "bg-violet-50 text-violet-800" },
};
const shortcuts = [
  { title: "조합원 명부", path: "/admin/members", icon: Users },
  { title: "출자금 처리 원장", path: "/admin/transactions", icon: ScrollText },
  { title: "블랙리스트", path: "/admin/blacklist", icon: Ban },
  { title: "서비스 캘린더", path: "/admin/calendar", icon: CalendarDays },
  { title: "공지사항", path: "/admin/notices", icon: Megaphone },
];
const financePath = "/admin/contributions?view=transfers";
const panel = "min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
const statusOrder = ["received", "awaiting_payment", "payment_confirmed", "under_review", "approved"];

export function AdminDashboard() {
  const visiblePaths = new Set([
    useAdminAction("/admin/applications", "read") ? "/admin/applications" : "",
    useAdminAction("/admin/increases", "read") ? "/admin/increases" : "",
    useAdminAction("/admin/withdrawals", "read") ? "/admin/withdrawals" : "",
    useAdminAction("/admin/contributions", "read") ? financePath : "",
    useAdminAction("/admin/members", "read") ? "/admin/members" : "",
    useAdminAction("/admin/transactions", "read") ? "/admin/transactions" : "",
    useAdminAction("/admin/blacklist", "read") ? "/admin/blacklist" : "",
    useAdminAction("/admin/calendar", "read") ? "/admin/calendar" : "",
    useAdminAction("/admin/notices", "read") ? "/admin/notices" : "",
  ]);
  const [summary, setSummary] = useState<MembershipSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    membershipOperations.summary().then(({ data }) => {
      if (active) setSummary(data);
    }).catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  const cards = [
    ...Object.entries(applications).map(([kind, item]) => ({
      ...item, description: "처리 중인 신청", count: summary ? summary.pending[kind] ?? 0 : null,
    })),
    { title: "은행 거래 대조", description: "확인 대기 거래", path: financePath, icon: Wallet, count: summary?.unmatched, tone: "bg-teal-50 text-teal-800" },
    { title: "조합원 목록", description: "활동 중인 조합원", path: "/admin/members", icon: Users, count: summary?.active, tone: "bg-slate-100 text-slate-700" },
  ].filter((card) => visiblePaths.has(card.path));
  const tasks = [...(summary?.stages ?? [])].sort((first, second) =>
    statusOrder.indexOf(first.status) - statusOrder.indexOf(second.status));
  const recent = summary?.recent ?? [];
  const numberLabel = (count: number | null | undefined) => count?.toLocaleString("ko-KR") ?? "—";

  return <div className="space-y-6 text-slate-900">
    <h1 className="text-2xl font-bold">대시보드</h1>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <section aria-label="조합원 운영 현황" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {cards.map(({ title, path, description, count, icon: Icon, tone }) => <Link key={path} to={path}
        className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-sky-400">
        <div className="flex items-center justify-between">
          <span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon size={18} aria-hidden="true" /></span>
          <ChevronRight size={16} className="text-slate-400 group-hover:text-sky-700" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-2xl font-bold tabular-nums">{numberLabel(count)}</p>
        <p className="mt-1 text-xs text-slate-600">{description}</p>
      </Link>)}
    </section>

    <div className="grid gap-5 xl:grid-cols-3">
      <section className={`${panel} xl:col-span-2`}>
        <h2 className="font-semibold">처리할 업무</h2>
        <div className="mt-3 divide-y divide-slate-100">
          {tasks.map(({ kind, status, total }) => {
            const item = applications[kind];
            return <Link key={`${kind}-${status}`} to={`${item.path}?status=${status}`}
              className="flex items-center gap-3 rounded-md px-2 py-3 hover:bg-slate-50">
              <item.icon size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
              <span className="flex-1 text-sm">{item.title} <span className="text-slate-500">· {membershipStatuses[status]}</span></span>
              <span className="shrink-0 text-sm tabular-nums">{numberLabel(total)}건</span>
              <ArrowRight size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
            </Link>;
          })}
          {visiblePaths.has(financePath) && Boolean(summary?.unmatched) && <Link to={financePath} className="flex items-center gap-3 px-2 py-3 hover:bg-slate-50">
            <Wallet size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
            <span className="flex-1 text-sm">은행 거래 대조 <span className="text-slate-500">· 확인 대기</span></span>
            <span className="text-sm tabular-nums">{numberLabel(summary?.unmatched)}건</span>
            <ArrowRight size={15} className="text-slate-400" aria-hidden="true" />
          </Link>}
          {summary && !tasks.length && !summary.unmatched && <p className="py-4 text-sm text-slate-600">처리 대기 중인 업무가 없습니다.</p>}
          {!summary && !error && <p role="status" className="py-4 text-sm text-slate-600">업무 현황을 불러오는 중…</p>}
        </div>
      </section>
      <section className={panel}>
        <h2 className="font-semibold">빠른 바로가기</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {shortcuts.filter(({ path }) => visiblePaths.has(path)).map(({ title, path, icon: Icon }) => <Link key={path} to={path}
            className="flex min-h-20 flex-col justify-center gap-2 rounded-lg bg-slate-50 p-3 text-sm font-medium hover:bg-sky-50">
            <Icon size={17} className="text-sky-800" aria-hidden="true" />{title}
          </Link>)}
        </div>
      </section>
    </div>

    <div className="grid gap-5 xl:grid-cols-3">
      <section className={`${panel} xl:col-span-2`}>
        <h2 className="font-semibold">월별 신청·완료 추이</h2>
        {summary && <div className="mt-4 h-[230px] text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.monthly} margin={{ left: -16 }}>
              <CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tickFormatter={(month: string) => `${Number(month.slice(-2))}월`} tickLine={false} />
              <YAxis allowDecimals={false} tickLine={false} />
              <Tooltip labelFormatter={(month) => String(month)} />
              <Legend />
              <Bar dataKey="received" name="접수" fill="#0284c7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completed" name="완료" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>}
      </section>
      <section className={panel}>
        <h2 className="font-semibold">최근 처리</h2>
        {summary && <ul className="mt-2 divide-y divide-slate-100">
          {recent.map(({ kind, status, created_at }, index) => <li className="py-2.5 text-sm" key={`${created_at}-${index}`}>
            <Link to={applications[kind].path} className="flex flex-wrap items-center justify-between gap-1 hover:text-sky-800">
              <span>{applications[kind].title} · {membershipStatuses[status]}</span>
              <time className="text-xs text-slate-500">{dateLabel(created_at)}</time>
            </Link>
          </li>)}
          {!recent.length && <li className="py-3 text-sm text-slate-600">최근 처리 기록이 없습니다.</li>}
        </ul>}
      </section>
    </div>
  </div>;
}
