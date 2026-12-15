import { useState } from "react";
import { toDataURL } from "qrcode";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

export function AdminEnrollment({ onClose, tokenFromLink }: { onClose: () => void; tokenFromLink?: string }) {
  const [enrollment, setEnrollment] = useState<{ token: string; secret: string; qr: string; identifier: string; initial_password: string }>();
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  return <section className="mt-6 space-y-4 border-t border-slate-200 pt-4">
    <h2 className="font-semibold">관리자 OTP 등록·복구</h2>
    {done ? <p role="status">등록을 마쳤습니다. 인증 앱의 코드가 새로 바뀌면 로그인해 주세요.</p> :
      <form className="grid gap-3" onSubmit={async (event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setStatus("");
        setBusy(true);
        try {
          if (enrollment) {
            if (fields.get("password") !== fields.get("confirm")) {
              setStatus("두 비밀번호가 일치해야 합니다.");
              return;
            }
            await requestJson("/admin/auth/enrollment/complete", { method: "POST", body: JSON.stringify({
              token: enrollment.token, password: fields.get("password"), otp_code: fields.get("otp"),
              identifier: enrollment.identifier || undefined, initial_password: enrollment.initial_password || undefined,
            }) }, PHASE1_API_BASE_URL);
            setEnrollment(undefined);
            setDone(true);
          } else {
            const token = String(fields.get("token")).trim();
            const identifier = String(fields.get("identifier")).trim();
            const initial_password = String(fields.get("initial_password"));
            const { data } = await requestJson<{ secret: string; provisioning_uri: string }>("/admin/auth/enrollment/start",
              { method: "POST", body: JSON.stringify({ token, identifier: identifier || undefined, initial_password: initial_password || undefined }) }, PHASE1_API_BASE_URL);
            const qr = await toDataURL(data.provisioning_uri, { width: 220, margin: 2 });
            setEnrollment({ token, identifier, initial_password, secret: data.secret, qr });
          }
        } catch (failure) {
          setStatus(failure instanceof Error ? failure.message : "등록을 진행할 수 없습니다.");
        } finally {
          setBusy(false);
        }
      }}>
        {enrollment ? <>
          <p className="text-sm">Google Authenticator에서 QR 코드를 스캔해 주세요.</p>
          <img src={enrollment.qr} width={220} height={220} alt="개인 OTP 등록 QR 코드" className="mx-auto" />
          <details><summary className="text-sm">설정 키로 직접 등록</summary>
            <output aria-label="인증 앱 설정 키" className="select-all break-all rounded bg-slate-100 p-2 font-mono">{enrollment.secret}</output>
          </details>
          <label className="grid gap-1">새 비밀번호
            <input className="rounded border p-2" type="password" name="password" minLength={12} autoComplete="new-password" required />
          </label>
          <label className="grid gap-1">새 비밀번호 확인
            <input className="rounded border p-2" type="password" name="confirm" minLength={12} autoComplete="new-password" required />
          </label>
          <label className="grid gap-1">인증 앱 코드
            <input className="rounded border p-2" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          </label>
        </> : <>
          <label className="grid gap-1">보안 관리자에게 받은 일회용 코드
            <input className="rounded border p-2" type="password" name="token" autoComplete="off" defaultValue={tokenFromLink} maxLength={64} required />
          </label>
          <label className="grid gap-1">관리자 ID<input className="rounded border p-2" name="identifier" autoComplete="username" /></label>
          <label className="grid gap-1">초기 비밀번호<input className="rounded border p-2" type="password" name="initial_password" autoComplete="current-password" /></label>
        </>}
        {status && <p role="alert" className="text-red-800">{status}</p>}
        <button disabled={busy} type="submit" className="rounded bg-slate-900 p-2 text-white">{enrollment ? "등록 완료" : "설정 키 확인"}</button>
      </form>}
    <button type="button" disabled={busy} onClick={onClose} className="text-sm font-semibold">로그인으로 돌아가기</button>
  </section>;
}
