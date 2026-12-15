import { useEffect, useState } from "react";
import { LocalMemberAccount } from "../components/LocalMemberAccount";
import { AdminEnrollment } from "../components/admin/AdminEnrollment";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { adminSession } from "../lib/api/posts";
import { ApiError } from "../lib/api/client";
import { Eye, EyeOff } from "lucide-react";

export function LoginPage() {
  const [memberLogin, setMemberLogin] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsOtp, setNeedsOtp] = useState(false);
  const [showEnrollment, setShowEnrollment] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [registrationToken] = useState(() => params.get("enroll") || undefined);
  const isAdmin = params.get("admin") === "1";
  const isLogin = isAdmin || memberLogin;
  useEffect(() => {
    if (isAdmin && registrationToken) {
      setShowEnrollment(true);
      if (params.has("enroll")) navigate("/login?admin=1", { replace: true });
    }
  }, [isAdmin, registrationToken, params, navigate]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isAdmin) {
      navigate("/mypage");
      return;
    }
    if (busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      await adminSession.login(String(form.get("email")), String(form.get("password")), String(form.get("otp") || "") || undefined);
      const from = location.state?.from;
      navigate(typeof from === "string" && /^\/admin(?:[/?]|$)/.test(from) ? from : "/admin", { replace: true });
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 428) setNeedsOtp(true);
      else setError(failure instanceof Error ? failure.message : "로그인할 수 없습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center py-16 bg-[#F7F2E8]">
      <div className="w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-full bg-[#1F4B43]/10 flex items-center justify-center mx-auto mb-4 text-2xl">
            <span>&#x1F33F;</span>
          </div>
          <h1 className="text-2xl text-[#1F2623] mb-2" style={{ fontWeight: 700 }}>
            {isAdmin ? "관리자 로그인" : isLogin ? "로그인" : "회원가입"}
          </h1>
          <p className="text-sm text-[#7A8584]">
            {isAdmin ? "부여받은 관리자 계정으로 로그인하세요" : isLogin ? "조합원 계정으로 로그인하세요" : "새 계정을 만들어 조합원이 되세요"}
          </p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#D6CCBC]/30">
          {isAdmin && showEnrollment ? <AdminEnrollment tokenFromLink={registrationToken} onClose={() => setShowEnrollment(false)} /> : <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div>
                <label className="block text-sm text-[#1F2623] mb-1.5" style={{ fontWeight: 600 }}>이름</label>
                <input
                  type="text"
                  placeholder="홍길동"
                  className="w-full px-4 py-3 rounded-xl bg-[#F7F2E8] border border-[#D6CCBC]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4B43]/30 focus:border-[#1F4B43]"
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-[#1F2623] mb-1.5" style={{ fontWeight: 600 }} htmlFor="login-email">이메일</label>
              <input
                id="login-email" name="email" autoComplete="username" type={isAdmin ? "text" : "email"} onChange={() => setNeedsOtp(false)}
                placeholder="example@email.com"
                className="w-full px-4 py-3 rounded-xl bg-[#F7F2E8] border border-[#D6CCBC]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4B43]/30 focus:border-[#1F4B43]"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-[#1F2623] mb-1.5" style={{ fontWeight: 600 }} htmlFor="login-password">비밀번호</label>
              <div className="relative">
                <input
                  id="login-password" name="password" autoComplete={isLogin ? "current-password" : "new-password"}
                  type={showPw ? "text" : "password"}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-[#F7F2E8] border border-[#D6CCBC]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4B43]/30 focus:border-[#1F4B43]"
                  required
                />
                <button type="button" aria-label={showPw ? "비밀번호 숨기기" : "비밀번호 표시"} onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A8584] cursor-pointer">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {isAdmin && needsOtp && <div>
              <label htmlFor="login-otp" className="mb-1.5 block text-sm font-semibold text-[#1F2623]">인증 앱 코드</label>
              <input id="login-otp" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code"
                pattern="[0-9]{6}" maxLength={6} required autoFocus
                className="w-full rounded-xl border border-[#D6CCBC]/40 bg-[#F7F2E8] px-4 py-3 text-sm focus:ring-2 focus:ring-[#1F4B43]/30" />
              <p className="mt-1.5 text-sm text-[#496359]">Google Authenticator에 표시된 6자리 코드를 입력하세요.</p>
            </div>}

            {isLogin && !isAdmin && (
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-[#7A8584] cursor-pointer">
                  <input type="checkbox" className="accent-[#1F4B43]" />
                  로그인 유지
                </label>
                <button type="button" className="text-[#1F4B43] hover:underline cursor-pointer" style={{ fontWeight: 500 }}>
                  비밀번호 찾기
                </button>
              </div>
            )}

            {isAdmin && error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button
              disabled={busy}
              type="submit"
              className="w-full px-6 py-3.5 rounded-xl bg-[#1F4B43] text-white hover:bg-[#2A6359] transition-colors cursor-pointer"
              style={{ fontWeight: 600 }}
            >
              {busy ? "로그인 중…" : isAdmin && needsOtp ? "인증하고 로그인" : isLogin ? "로그인" : "가입하기"}
            </button>
            {isAdmin && <button type="button" onClick={() => setShowEnrollment(true)} className="text-sm font-semibold text-[#1F4B43]">
              등록·복구 코드 사용
            </button>}
          </form>}

          {!isAdmin && <div className="mt-6 text-center text-sm text-[#7A8584]">
            {isLogin ? "아직 계정이 없으신가요?" : "이미 계정이 있으신가요?"}
            <button
              onClick={() => setMemberLogin(!isLogin)}
              className="ml-1 text-[#1F4B43] cursor-pointer hover:underline"
              style={{ fontWeight: 600 }}
            >
              {isLogin ? "회원가입" : "로그인"}
            </button>
          </div>}
        </div>
        {!isAdmin && <LocalMemberAccount />}
      </div>
    </div>
  );
}
