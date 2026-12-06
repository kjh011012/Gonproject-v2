import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { ADMIN_SESSION_ENDED, ApiError } from "../../lib/api/client";
import { adminSession } from "../../lib/api/posts";
import { AdminLayout } from "./AdminLayout";

export function AdminAccess() {
  const location = useLocation();
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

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
  return status === "ready" ? <AdminLayout /> : <p role="status" className="p-8">로그인 상태 확인 중…</p>;
}
