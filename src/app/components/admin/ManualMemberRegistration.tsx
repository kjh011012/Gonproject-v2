import { useState, type FormEvent } from "react";
import { membershipApi, type RegistrationReview } from "../../lib/api/membership";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";

const controls = {
  name: "성명", phone: "연락처", birth_date: "생년월일", joined_on: "가입일",
  source_no: "기존 명부 NO", join_evidence: "가입일 근거", notes: "관리자 메모",
} as const;
const fieldClass = "rounded-lg border border-slate-300 px-3 py-2";
const buttonClass = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40";

export function RegistrationCandidates({ review }: { review: RegistrationReview }) {
  return <div className="space-y-1 text-sm">
    <p className="font-semibold">{review.total ? `중복 후보 ${review.total}건` : "중복 후보 없음"}</p>
    {review.blocked && <p role="alert" className="text-red-800">강하게 일치하는 조합원이 있어 신규 등록을 진행할 수 없습니다.</p>}
    <ul className="space-y-1">{review.candidates.map((candidate) => <li key={candidate.ref}>
      {candidate.ref} · {candidate.fields.map((field) => controls[field as keyof typeof controls] ?? field).join(", ")}
      {candidate.blocking ? " · 등록 차단" : ""}
    </li>)}</ul>
  </div>;
}

export function ManualMemberRegistration({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState<RegistrationReview>();
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const profile = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value || null]));
    setBusy(true);
    setError("");
    try {
      if (!review) {
        setReview((await membershipApi.reviewManual(profile)).data);
      } else {
        const { data } = await membershipApi.registerManual({ profile, request_id: requestId, review: confirmed ? review.review : null });
        setOutcome(`등록 완료 · ${data.member_no}`);
        onSaved();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "등록 요청을 처리할 수 없습니다.");
      setReview(undefined);
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  }

  function changeOpen(value: boolean) {
    if (busy) return;
    setOpen(value);
    setReview(undefined);
    setConfirmed(false);
    setOutcome("");
    setError("");
    if (value) setRequestId(crypto.randomUUID());
  }

  return <Sheet open={open} onOpenChange={changeOpen}>
    <button className={buttonClass} onClick={() => changeOpen(true)}>가상 조합원 직접 등록</button>
    <SheetContent side="right" closeLabel="닫기" className="w-full overflow-y-auto bg-white sm:max-w-lg">
      <SheetHeader>
        <SheetTitle>가상 조합원 직접 등록</SheetTitle>
        <SheetDescription>연락처, 생년월일 또는 가입일 근거 가운데 하나를 입력하고 중복 후보를 확인해 주세요.</SheetDescription>
      </SheetHeader>
      {outcome ? <p className="px-4 font-semibold" role="status">{outcome}</p> : <form className="space-y-4 px-4 pb-8" onSubmit={submit}
        onChange={(event) => {
          if (event.target instanceof HTMLInputElement && event.target.name) {
            setReview(undefined);
            setConfirmed(false);
            setRequestId(crypto.randomUUID());
          }
        }}>
        <fieldset className="space-y-3" disabled={busy}>
          {Object.entries(controls).map(([key, label]) => <label className="grid gap-1 text-sm font-semibold" key={key}>
            {label}
            <input className={fieldClass} name={key} required={key === "name"}
              type={key === "phone" ? "tel" : key.endsWith("_date") || key === "joined_on" ? "date" : "text"}
              maxLength={["join_evidence", "notes"].includes(key) ? 500 : key === "phone" ? 20 : 100} />
          </label>)}
        </fieldset>
        {review && <RegistrationCandidates review={review} />}
        {review && review.total > 0 && !review.blocked && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          별개의 조합원임을 확인했습니다.
        </label>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button className={buttonClass} disabled={busy || review?.blocked || Boolean(review?.total && !confirmed)}>
          {review ? "승인하고 등록" : "중복 검토"}
        </button>
      </form>}
    </SheetContent>
  </Sheet>;
}
