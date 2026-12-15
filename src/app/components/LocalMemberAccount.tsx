import { useEffect, useState, type FormEvent } from "react";
import { PHASE1_API_BASE_URL, requestJson } from "../lib/api/client";

const path = "/public/member-account";
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

export function LocalMemberAccount() {
  const [available, setAvailable] = useState(false);
  const [account, setAccount] = useState("");
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    requestJson(path + "/capabilities", {}, PHASE1_API_BASE_URL)
      .then(() => { if (live) setAvailable(true); }).catch(() => {});
    return () => { live = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>, action: "register" | "login" | "claim") {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const fields = Object.fromEntries(new FormData(form));
      const { data } = await requestJson<{ account?: string; token?: string }>(`${path}/${action}`, {
        method: "POST", body: JSON.stringify(fields),
        headers: action === "claim" ? { Authorization: `Bearer ${token}` } : undefined,
      }, PHASE1_API_BASE_URL);
      form.reset();
      if (data.account) {
        setAccount(data.account);
        setMessage("가상 계정이 만들어졌습니다. 계정 ID를 보관해 주세요.");
      }
      if (data.token) {
        setToken(data.token);
        setMessage("로그인했습니다. 사무국에서 받은 본인 확인 코드를 입력해 주세요.");
      }
      if (action === "claim") setMessage("확인 요청을 접수했습니다.");
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "요청을 처리할 수 없습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (!available) return null;
  return <details className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
    <summary className="cursor-pointer font-semibold">가상 조합원 계정 연결</summary>
    {message && <p role="status">{message}</p>}
    {token ? <form className="space-y-2" onSubmit={(event) => void submit(event, "claim")}>
      <label className="grid gap-1">본인 확인 코드
        <input className={input} name="code" minLength={43} maxLength={43} required />
      </label>
      <button type="submit" className="font-semibold text-slate-800" disabled={busy}>연결 요청</button>
    </form> : <>
      <form className="space-y-2" onSubmit={(event) => void submit(event, "login")}>
        <label className="grid gap-1">가상 계정 ID
          <input className={input} name="account" value={account} onChange={(event) => setAccount(event.target.value)}
            pattern="[a-f0-9]{32}" required />
        </label>
        <label className="grid gap-1">계정 비밀번호
          <input className={input} name="password" type="password" autoComplete="current-password" minLength={12} required />
        </label>
        <button className="font-semibold text-slate-800" disabled={busy}>가상 계정 로그인</button>
      </form>
      <details className="space-y-2">
        <summary className="cursor-pointer">새 가상 계정 만들기</summary>
        <form className="space-y-2" onSubmit={(event) => void submit(event, "register")}>
          <label className="grid gap-1">새 계정 비밀번호
            <input className={input} name="password" type="password" autoComplete="new-password" minLength={12} required />
          </label>
          <button className="font-semibold text-slate-800" disabled={busy}>가상 계정 발급</button>
        </form>
      </details>
    </>}
  </details>;
}
