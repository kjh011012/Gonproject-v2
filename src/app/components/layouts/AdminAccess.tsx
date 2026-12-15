import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { ADMIN_SESSION_ENDED, ApiError } from "../../lib/api/client";
import { adminSession } from "../../lib/api/posts";
import { AdminLayout } from "./AdminLayout";
import menuCatalog from "../../../../backend/admin_menu.json";

export function AdminAccess() {
  const location = useLocation();
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [menus, setMenus] = useState<Record<string, string[]> | undefined>();

  useEffect(() => {
    let active = true;
    let sessionVersion = 0;
    const deny = () => {
      sessionVersion++;
      setStatus("denied");
    };
    async function checkSession() {
      const version = sessionVersion;
      try {
        const { data } = await adminSession.me();
        if (active && version === sessionVersion) {
          setMenus(data.menu_actions);
          setStatus(data.roles.includes("admin") ? "ready" : "denied");
        }
      } catch (error) {
        if (active && version === sessionVersion) {
          setStatus(error instanceof ApiError && [401, 403].includes(error.status) ? "denied" : "error");
        }
      }
    }
    void checkSession();
    const timer = window.setInterval(() => void checkSession(), 60_000);
    const onFocus = () => void checkSession();
    window.addEventListener(ADMIN_SESSION_ENDED, deny);
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener(ADMIN_SESSION_ENDED, deny);
      window.removeEventListener("focus", onFocus);
    };
  }, [attempt, location.pathname]);

  if (status === "denied") {
    return <Navigate to="/login?admin=1" replace state={{ from: location.pathname + location.search }} />;
  }
  if (status === "error") {
    return (
      <div className="min-h-screen grid place-content-center gap-4 text-center">
        <p role="alert">관리자 서버에 연결할 수 없습니다.</p>
        <button onClick={() => { setStatus("loading"); setAttempt((value) => value + 1); }} className="text-[#1F6B78] underline">다시 시도</button>
      </div>
    );
  }
  if (status !== "ready") return <p role="status" className="p-8">로그인 상태 확인 중…</p>;
  if (menus) {
    const permitted = menuCatalog.flatMap((group) => group.items).map((item) => item.path).filter((path) => menus[path]?.includes("read"));
    if (!permitted.length) return <div className="grid justify-items-start gap-3 p-8">
      <p role="alert">부여된 관리자 업무 메뉴가 없습니다.</p>
      <button className="text-sm font-semibold text-[#1F6B78]" onClick={() => {
        void adminSession.logout().then(() => setStatus("denied")).catch(() => setStatus("error"));
      }}>로그아웃</button>
    </div>;
    if (!permitted.includes(location.pathname)) {
      if (location.pathname === "/admin") return <Navigate to={permitted[0]} replace />;
      return <div className="p-8"><p role="alert">이 메뉴에 접근할 권한이 없습니다.</p>
        <NavigateToAllowed path={permitted[0]} /></div>;
    }
  }
  return <AdminLayout menuActions={menus} />;
}

function NavigateToAllowed({ path }: { path: string }) {
  return <a className="underline" href={`#${path}`}>허용된 업무로 이동</a>;
}
