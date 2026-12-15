import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

type Props = {
  purpose: "accounts" | "exports" | "finance";
  onClose: () => void;
  onVerified: (proof: string) => Promise<void>;
};

export function AdminReverifyDialog({ purpose, onClose, onVerified }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent>
      <DialogTitle>관리자 재인증</DialogTitle>
      <DialogDescription>비밀번호와 직전 인증에 사용하지 않은 새 코드를 입력해 주세요.</DialogDescription>
      <form className="grid gap-3" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError("");
        try {
          const { data } = await requestJson<{ proof: string }>("/admin/auth/reverify", {
            method: "POST",
            body: JSON.stringify({ purpose, password: form.get("password"), otp_code: form.get("otp") }),
          }, PHASE1_API_BASE_URL);
          await onVerified(data.proof);
          onClose();
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : "재인증에 실패했습니다.");
        } finally {
          setBusy(false);
        }
      }}>
        <label className="grid gap-1">비밀번호
          <input className="rounded border p-2" type="password" name="password" autoComplete="current-password" required />
        </label>
        <label className="grid gap-1">인증 앱 코드
          <input className="rounded border p-2" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
        </label>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <button disabled={busy} type="submit" className="rounded bg-slate-900 p-2 font-semibold text-white">인증하고 계속</button>
      </form>
    </DialogContent>
  </Dialog>;
}
