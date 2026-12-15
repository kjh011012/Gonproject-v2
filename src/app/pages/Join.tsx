import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { ArrowDown, ArrowLeft, ArrowRight, Check, ChevronRight, CircleCheck, Home, ShieldCheck } from "lucide-react";
import { useInView } from "motion/react";
import meetingImage from "../../assets/home-guide-cooperative.webp";
import applicationImage from "../../assets/home-guide-membership.webp";
import careImage from "../../assets/home-guide-services.webp";
import processIcons from "../../assets/membership-process-icons.webp";
import "../../styles/membership-application.css";
import { MembershipSignature } from "../components/MembershipSignature";
import {
  dateLabel, membershipApi, membershipKinds, won,
  type MembershipKind, type MembershipReceipt,
} from "../lib/api/membership";

const panel = "membership-panel";
const primary = "membership-button membership-button-primary";
const secondary = "membership-button membership-button-secondary";
const inputStyle = "membership-input";
const contributionAccountNumber = "203-12-0040545";
const contributionAccount = `산림조합 ${contributionAccountNumber}`;
const contributionAccountHolder = "이재명";
const reducedContributionGroups = "기초생활보장 수급자, 장애인, 한부모가정, 결혼이민자, 희귀난치성 질환자";
const contributionPresets = [50_000, 100_000, 200_000, 300_000, 400_000, 500_000, 1_000_000, 2_000_000, 5_000_000];
const maximumContribution = 100_000_000;

const guides = {
  apply: {
    title: "조합원 가입·증좌",
    image: applicationImage,
    process: [
      { icon: "application", title: "신청서 제출", description: "가입 또는 증좌를 선택하고 신청서를 작성해 주세요." },
      { icon: "payment", title: "출자금 납부", description: "사무국에서 확인한 후 납부 방법을 안내합니다." },
      { icon: "approval", title: "가입 승인·증좌 반영", description: "사무국이 입금을 확인하면 가입을 승인하거나 출자금 잔액에 반영합니다." },
      { icon: "result", title: "처리 결과 확인", description: "사무국이 처리 결과를 안내합니다. 가입 승인 시 조합원 번호를 함께 안내합니다." },
    ],
  },
  withdraw: {
    title: "조합원 탈퇴·환급",
    image: careImage,
    process: [
      { icon: "application", title: "신청서 제출", description: "조합원 정보와 탈퇴 사유, 출자금 처리 방법을 작성해 주세요." },
      { icon: "review", title: "조합 심사·승인", description: "조합이 정관에 따라 환급 대상과 일정을 확인합니다." },
      { icon: "refund", title: "출자금 정산", description: "승인 후 신청한 방법에 따라 출자금을 정산합니다." },
      { icon: "result", title: "탈퇴·환급 결과 확인", description: "탈퇴와 출자금 정산이 끝나면 사무국에서 결과를 안내합니다." },
    ],
  },
};

const membershipNav = [
  { key: "apply", title: "가입·증좌", to: "/join" },
  { key: "withdraw", title: "탈퇴·환급", to: "/join/withdraw" },
] as const;

type MembershipSection = (typeof membershipNav)[number]["key"];

function MembershipLayout({ active, title, image, children }: {
  active: MembershipSection;
  title: string;
  image: string;
  children: React.ReactNode;
}) {
  return <div className="membership-page">
    <header className="subpage-hero-height membership-hero" data-section={active}>
      <img className="membership-hero-photo" src={image} alt="" fetchPriority="high" />
      <div className="membership-width membership-hero-content">
        <div className="membership-breadcrumb">
          <Link to="/"><Home size={15} aria-hidden="true" /> 홈</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/join">조합원</Link>
        </div>
        <h1>{title}</h1>
      </div>
    </header>
    <nav className="membership-width membership-nav" aria-label="조합원 메뉴">
      {membershipNav.map(({ key, title: label, to }) =>
        <Link key={key} to={to} aria-current={active === key ? "page" : undefined}><span>{label}</span></Link>
      )}
    </nav>
    {children}
  </div>;
}

function focusApplication() {
  const section = document.getElementById("membership-application");
  section?.scrollIntoView({ block: "start" });
  section?.focus({ preventScroll: true });
}

function MembershipIllustration({ icon }: { icon: string }) {
  return <span className="membership-process-art" data-illustration={icon} style={{ backgroundImage: `url("${processIcons}")` }} aria-hidden="true" />;
}

type MembershipPolicy = Awaited<ReturnType<typeof membershipApi.policy>>["data"];

function ApplicationPage({ mode }: { mode: "apply" | "withdraw" }) {
  const guide = guides[mode];
  const process = useRef<HTMLOListElement>(null);
  const showProgress = useInView(process, { once: true, margin: "0px 0px -48px 0px" });
  const [params] = useSearchParams();
  const { pathname, search, hash } = useLocation();
  const applicationHash = "#membership-application";
  const applicationOpen = hash === applicationHash;
  const applicationTarget = { pathname, search, hash: applicationHash };
  const initialKind = params.get("type") === "increase" ? "increase" : "join";
  const [selection, setSelection] = useState<{ initial: "join" | "increase"; current: "join" | "increase" } | null>(null);
  const [policy, setPolicy] = useState<MembershipPolicy | null>(null);
  const [policyError, setPolicyError] = useState("");
  const selected = selection?.initial === initialKind ? selection.current : initialKind;
  const kind = mode === "withdraw" ? "withdraw" : selected;
  useEffect(() => {
    let live = true;
    membershipApi.policy().then(({ data }) => { if (live) setPolicy(data); })
      .catch((error: Error) => { if (live) setPolicyError(error.message); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!applicationOpen) return;
    const frame = requestAnimationFrame(focusApplication);
    return () => cancelAnimationFrame(frame);
  }, [applicationOpen]);

  return <MembershipLayout active={mode} title={guide.title} image={guide.image}>
    <section className="membership-process" hidden={applicationOpen} aria-labelledby="membership-process-title">
      <div className="membership-width membership-section-heading">
        <h2 id="membership-process-title">{mode === "apply" ? "가입·증좌 절차" : "탈퇴·환급 절차"}</h2>
        <Link to={applicationTarget} className={secondary}>온라인 신청 <ArrowDown size={17} /></Link>
      </div>
      <ol ref={process} className="membership-width membership-process-list" role="list" data-in-view={showProgress || undefined}>
        {guide.process.map(({ icon, title, description }, index) => <li key={title}>
          <MembershipIllustration icon={icon} />
          <span className="membership-process-number">{index + 1}단계</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </li>)}
      </ol>
    </section>

    {applicationOpen ? (
      <section className="membership-apply" id="membership-application" tabIndex={-1} aria-labelledby="membership-apply-title">
        <Application key={`${mode}-${initialKind}`} kind={kind} policy={policy} policyError={policyError} overviewPath={pathname} onSelect={mode === "apply" ? (current) => setSelection({ initial: initialKind, current }) : undefined} />
      </section>
    ) : (
      <section className="membership-application-entry" data-mode={mode} aria-labelledby="membership-application-guide">
        {mode === "apply" ? (
          <>
            <h2 id="membership-application-guide">
              <span>출자금 납부계좌</span>
              <span>{contributionAccount}</span>
              <span>[예금주] {contributionAccountHolder}</span>
            </h2>
            <ul>
              {policy && <li>조합원 가입 시 최소 출자금은 {won(policy.join_minimum)}입니다.</li>}
              {policy && <li>단, {reducedContributionGroups}의 최소 출자금은 <strong>{won(policy.reduced_join_minimum)}</strong>입니다.</li>}
              <li>조합원 가입은 개인만 신청할 수 있으며, 신청서에는 신청인 서명이 필요합니다.</li>
              <li>기존 조합원이 증좌하는 경우 조합원 번호와 등록 연락처를 준비해 주세요.</li>
              <li>신청서를 제출한 뒤 사무국 안내에 따라 위 계좌로 출자금을 납부해 주세요.</li>
              <li>탈퇴를 신청하면 사무국에서 출자금 정산 및 환급 일정을 안내합니다.</li>
            </ul>
          </>
        ) : (
          <>
            <h2 id="membership-application-guide">탈퇴·환급 안내사항</h2>
            <ul>
              <li><strong>준비사항</strong> · 등록 연락처를 준비해 주세요. 조합원 연번과 가입일은 아는 경우에만 입력하시면 됩니다.</li>
              <li><strong>환급계좌</strong> · 온라인 신청에서 수집하지 않으며, 접수 후 사무국에서 별도로 안내합니다.</li>
              <li><strong>처리 일정</strong> · 접수 후 사무국에서 승인과 출자금 정산 일정을 안내합니다.</li>
            </ul>
          </>
        )}
        <Link to={applicationTarget} className={`${primary} membership-application-entry-link`}>
          <span className="membership-application-entry-art" aria-hidden="true">
            <MembershipIllustration icon="application" />
            <MembershipIllustration icon={mode === "apply" ? "payment" : "refund"} />
          </span>
          {mode === "apply" ? "조합원 가입·증좌 신청" : "조합원 탈퇴·환급 신청"} <ArrowRight size={20} aria-hidden="true" />
        </Link>
      </section>
    )}
  </MembershipLayout>;
}

export function JoinPage() {
  return <ApplicationPage mode="apply" />;
}

type Form = typeof emptyForm;
const emptyForm = {
  member_type: "individual", name: "", phone: "", address: "", birth_date: "", email: "",
  organization: "", registration: "", member_no: "", amount: "", depositor: "",
  reason: "", withdrawal_reasons: [] as string[], member_joined_on: "",
  refund_mode: "full", refund_amount: "", reported_balance: "", requested_on: "", refund_acknowledged: false,
  signature: "", optional_contact: false, privacy_consent: false, terms_confirmed: false, reduced_contribution: false,
  payment_acknowledged: false, withdrawal_acknowledged: null as boolean | null,
  receipt_sms_requested: false,
};

const stages = ["절차 안내", "개인정보 동의", "신청서 작성", "입력 확인", "접수 완료"];
const applicationPhases = [
  { label: "신청 유형·동의", illustration: "application" },
  { label: "정보 입력·확인", illustration: "review" },
  { label: "접수 완료", illustration: "result" },
];
const refundOptions = { donate: "조합에 전액 후원", full: "출자금 전액 환급", partial: "일부 환급하고 나머지는 조합에 후원" };
const withdrawalReasons = ["거리(이사 포함)", "조합사업 미이용", "서비스 불만족", "기타"];
const seoulDate = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
function makeKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function applicationPayload(form: Form, kind: MembershipKind, submissionKey: string, consentVersion: string, signaturePath: string) {
  const { birth_date, amount, refund_mode, refund_amount, reported_balance, requested_on, refund_acknowledged, withdrawal_reasons, member_joined_on, optional_contact, payment_acknowledged, withdrawal_acknowledged, receipt_sms_requested, ...values } = form;
  return { ...values, kind, submission_key: submissionKey, consent_version: consentVersion,
    ...(kind === "withdraw" ? {
      reported_balance: reported_balance === "" ? null : Number(reported_balance), requested_on, refund_acknowledged,
      withdrawal_reasons, member_joined_on: member_joined_on || null,
    } : { payment_acknowledged, withdrawal_acknowledged }),
    ...(signaturePath ? { signature: form.name, signature_path: signaturePath } : {}),
    ...(receipt_sms_requested ? { receipt_sms_requested: true } : {}),
    birth_date: form.member_type === "individual" ? birth_date : null,
    organization: form.member_type === "organization" ? form.organization : "",
    registration: form.member_type === "organization" ? form.registration : "",
    member_no: kind !== "join" ? form.member_no : "",
    amount: kind !== "withdraw" ? Number(amount) : null,
    reduced_contribution: kind === "join" && form.member_type === "individual" && form.reduced_contribution,
    depositor: kind !== "withdraw" ? form.depositor : "",
    reason: kind === "withdraw" && withdrawal_reasons.includes("기타") ? form.reason : "",
    refund_mode: kind === "withdraw" ? refund_mode : null,
    refund_amount: kind === "withdraw" && refund_mode === "partial" ? Number(refund_amount) : null,
    optional_contact: kind === "join" && optional_contact,
  };
}

export function MembershipApplyRoute() {
  const { flow } = useParams();
  if (flow === "withdraw") return <ApplicationPage mode="withdraw" />;
  if (flow === "apply" || flow === "increase") {
    return <Navigate replace to={{ pathname: "/join", search: flow === "increase" ? "?type=increase" : "", hash: "#membership-application" }} />;
  }
  return <MembershipLayout active="apply" title="신청 페이지를 찾을 수 없습니다" image={meetingImage}><div className="membership-width py-8"><Link to="/join" className={secondary}>가입·증좌 안내</Link></div></MembershipLayout>;
}

function Application({ kind, policy, policyError, overviewPath, onSelect }: {
  kind: MembershipKind;
  policy: MembershipPolicy | null;
  policyError: string;
  overviewPath: string;
  onSelect?: (kind: "join" | "increase") => void;
}) {
  const [step, setStep] = useState(0);
  const phase = Math.floor(step / 2);
  const [form, setForm] = useState<Form>(() => ({ ...emptyForm, requested_on: kind === "withdraw" ? seoulDate() : "" }));
  const [submissionKey, setSubmissionKey] = useState(makeKey);
  const [receipt, setReceipt] = useState<MembershipReceipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [signatureMethod, setSignatureMethod] = useState<"draw" | "type">("draw");
  const [signaturePath, setSignaturePath] = useState("");
  const fieldPrefix = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const contributionInput = useRef<HTMLInputElement>(null);
  const canReceiveReceiptSms = policy?.receipt_sms_available && /^010[0-9]{8}$/.test(form.phone.replace(/[ -]/g, ""));
  const eligibleForReduction = kind === "join" && form.member_type === "individual";
  const useDrawnSignature = signatureMethod === "draw";
  const minimumContribution = eligibleForReduction && form.reduced_contribution ? policy?.reduced_join_minimum : policy?.join_minimum;
  const contributionOptions = kind === "join" && minimumContribution !== undefined
    ? [minimumContribution, ...contributionPresets.filter((value) => value > minimumContribution)]
    : contributionPresets;
  function go(next: number) {
    setProblem("");
    setCopyStatus("");
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function advance(event: FormEvent) {
    event.preventDefault();
    if (step === 2) {
      if (kind === "withdraw" && !form.withdrawal_reasons.length) {
        setProblem("탈퇴 사유를 하나 이상 선택해 주세요.");
        document.getElementById(`${fieldPrefix}-withdrawal-reasons`)?.querySelector("input")?.focus();
        return;
      }
      if (kind !== "withdraw" && form.withdrawal_acknowledged !== true) {
        setProblem("탈퇴·환급 안내 확인에 동의해 주세요.");
        return;
      }
      if (useDrawnSignature && !signaturePath) {
        setProblem("서명란에 서명해 주세요.");
        return;
      }
      if (!useDrawnSignature && form.signature.trim() !== form.name.trim()) {
        setProblem("신청인과 서명에 같은 이름을 입력해 주세요.");
        return;
      }
    }
    if (step < 3) {
      go(step + 1);
      return;
    }
    if (busy || !policy) return;
    const consentVersion = kind === "withdraw" ? policy.withdrawal_form_version : policy.application_form_version;
    if (!consentVersion) {
      setProblem("서버에서 새 신청서 접수를 준비 중입니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      const { data } = await membershipApi.submit(applicationPayload(
        { ...form, receipt_sms_requested: !!canReceiveReceiptSms && form.receipt_sms_requested },
        kind, submissionKey, consentVersion, useDrawnSignature ? signaturePath : "",
      ));
      setReceipt(data);
      setForm(emptyForm);
      setSignaturePath("");
      go(4);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "접수하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  function field(key: keyof Form, label: string, attributes: React.InputHTMLAttributes<HTMLInputElement> = {}) {
    const labelId = `${fieldPrefix}-${key}`;
    return <label className="membership-field-row">
      <span className="membership-field-label"><span id={labelId}>{label}</span>{attributes.required && <span aria-hidden="true"> *</span>}</span>
      <span className="membership-field-control">
        <input ref={key === "amount" ? contributionInput : undefined} className={inputStyle} aria-labelledby={labelId} {...attributes} value={String(form[key])} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
      </span>
    </label>;
  }
  async function copyContributionAccount() {
    try {
      await navigator.clipboard.writeText(contributionAccountNumber);
      setCopyStatus("계좌번호를 복사했습니다.");
    } catch {
      setCopyStatus("계좌번호를 선택해 직접 복사해 주세요.");
    }
  }
  function check(key: "privacy_consent" | "terms_confirmed" | "optional_contact" | "reduced_contribution" | "payment_acknowledged" | "refund_acknowledged" | "receipt_sms_requested", label: string, required = true) {
    return <label className="membership-consent-choice">
      <input className="mt-1 size-4 accent-[#204d40]" type="checkbox" checked={form[key]} required={required} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} />
      {label}
    </label>;
  }

  return <div className={`membership-width ${panel}`}>
    <Link to={overviewPath} className="membership-application-back"><ArrowLeft size={16} aria-hidden="true" /> 절차 안내로 돌아가기</Link>
    <ol aria-label="신청 진행 단계" className="membership-stepper">
      {applicationPhases.map(({ label, illustration }, index) => <li key={label} aria-current={phase === index ? "step" : undefined}>
        <MembershipIllustration icon={illustration} />
        <span className="membership-step-label">
          <span className="membership-step-marker">
            {index < phase ? <><Check size={13} aria-hidden="true" /> 완료</> : `${index + 1}단계`}
          </span>
          {label}
        </span>
      </li>)}
    </ol>
    <div className="membership-application-heading">
      <h2 id="membership-apply-title">{onSelect ? "조합원 가입·증좌 신청" : "조합원 탈퇴·환급 신청"}</h2>
      {onSelect && <div className="membership-application-intro">
        <p>(가칭)G온돌봄의 신규 조합원 가입과 기존 조합원의 출자금 증좌를 온라인으로 신청할 수 있습니다.</p>
        <p>신청서는 사무국에 접수됩니다. 출자금 납부 확인과 가입 승인은 접수 후 진행됩니다.</p>
      </div>}
    </div>
    <div className="membership-panel-body">
      <div className="membership-step-title">
        {step > 0 && <span>{membershipKinds[kind]}</span>}
        <h3 ref={heading} tabIndex={-1}>{step === 0 && onSelect ? "신청 유형을 선택해 주세요" : stages[step]}</h3>
      </div>
      {receipt ? <ReceiptCard receipt={receipt} /> :
        <form onSubmit={advance} className="space-y-6">
          {step === 0 && <>
            {onSelect && <fieldset className="membership-type-options">
              <legend className="sr-only">신청 종류</legend>
              {([
                ["join", "application", "처음 조합원으로 가입하는 개인"],
                ["increase", "payment", "기존 조합원의 출자금 추가"],
              ] as const).map(([value, illustration, description]) => <label key={value} className="membership-type-card" data-kind={value}>
                <input type="radio" name="membership-kind" checked={kind === value} onChange={() => {
                  setForm(emptyForm);
                  setSignatureMethod("draw");
                  setSignaturePath("");
                  setSubmissionKey(makeKey());
                  setProblem("");
                  onSelect(value);
                }} />
                <MembershipIllustration icon={illustration} />
                <span className="membership-type-label"><strong>{membershipKinds[value]}</strong><small>{description}</small></span>
              </label>)}
            </fieldset>}
            {kind === "withdraw" ? (
              <div className="membership-note">
                <ShieldCheck size={22} aria-hidden="true" />
                <div>
                  <h4>탈퇴·환급 신청 전 확인</h4>
                  <p>접수 후 사무국에서 출자금 정산 일정과 환급계좌 제출 방법을 별도로 안내합니다.</p>
                  <p>등록 연락처를 준비해 주세요. 조합원 연번과 가입일은 모르면 비워 두셔도 됩니다.</p>
                </div>
              </div>
            ) : kind === "increase" && (
              <p className="text-sm leading-relaxed">조합원 번호와 등록 연락처를 준비해 주세요. 번호는 사무국에 문의하실 수 있습니다.</p>
            )}
            {policyError && <p role="alert" className="text-sm text-red-800">{policyError}</p>}
            {policy && !policy.accepting && <p role="status" className="text-sm text-[#784317]">온라인 접수를 준비 중입니다. 사무국에 문의해 주세요.</p>}
          </>}
          {step === 1 && <>
            <dl className="membership-application-details">
              <div><dt className="font-bold">수집·이용 목적</dt><dd>신청 접수, 조합원 확인, 출자금 관리, 처리 결과 안내</dd></div>
              <div><dt className="font-bold">수집 항목</dt><dd>신청인 이름, 연락처, 주소, 생년월일{kind === "increase" && " 또는 단체명·등록번호"}, 서명 이름과 동의 기록, 손글씨 서명(선택 시){kind !== "withdraw" && ", 입금 및 탈퇴·환급 안내 확인 기록"}{kind === "join" ? ", 출자금과 입금자명, 우대 출자금 적용 신청 여부, 선택 이메일·소식 안내 여부" : kind === "increase" ? ", 조합원 번호, 출자금과 입금자명, 선택 이메일" : ", 탈퇴 사유, 출자금 처리 방법과 요청 환급액, 신청일, 환급 안내 확인 기록, 선택 항목(조합원 연번, 조합 가입일, 누적 출자금, 이메일)"}</dd></div>
              <div><dt className="font-bold">보유와 이용</dt><dd>신청 처리와 조합원 관리에 필요한 기간 동안 보관하며, 관련 법령에 보존 의무가 있는 기록은 그 기간 동안 별도로 보관합니다.</dd></div>
              <div><dt className="font-bold">동의 거부</dt><dd>동의를 거부할 수 있습니다. 필수 항목에 동의하지 않으면 온라인으로 신청할 수 없습니다.</dd></div>
            </dl>
            <div className="membership-consent-list">
              {check("privacy_consent", "[필수] 신청 처리를 위한 개인정보 수집·이용에 동의합니다.")}
              {check("terms_confirmed", kind === "withdraw" ? "[필수] 탈퇴와 출자금 환급 안내를 확인했습니다." : "[필수] 출자금 납부와 조합의 승인 절차를 확인했습니다.")}
              {kind === "join" && check("optional_contact", "[선택] 조합 소식과 행사 안내를 받겠습니다.", false)}
            </div>
          </>}
          {step === 2 && <>
            <div className="membership-fields-heading">
              <h4>조합원 정보</h4><span><b aria-hidden="true">*</b> 필수 입력 항목</span>
            </div>
            <div className="membership-field-list">
              {kind === "increase" && <label className="membership-field-row">
                <span className="membership-field-label">조합원 유형</span>
                <span className="membership-field-control">
                  <select className={inputStyle} value={form.member_type} onChange={(event) => setForm({ ...form, member_type: event.target.value, reduced_contribution: false })}>
                    <option value="individual">개인</option><option value="organization">법인·단체</option>
                  </select>
                </span>
              </label>}
              {field("name", form.member_type === "individual" ? "이름" : "대표자 이름", { required: true, maxLength: 100, autoComplete: "name" })}
              {kind === "withdraw" && field("member_no", "조합원 연번 (선택)", { maxLength: 30, placeholder: "아는 경우만 입력해 주세요" })}
              {form.member_type === "individual"
                ? field("birth_date", "생년월일", { type: "date", required: true, min: "1900-01-01", max: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }) })
                : <>{field("organization", "법인·단체명", { required: true, maxLength: 100 })}{field("registration", "법인·사업자 등록번호 또는 고유번호", { required: true, pattern: "[0-9\\-]{8,30}", inputMode: "numeric" })}</>}
              {kind === "withdraw" && field("member_joined_on", "조합 가입일 (선택)", { type: "date", min: "1900-01-01", max: seoulDate() })}
              {field("phone", "연락처", { type: "tel", required: true, maxLength: 20, autoComplete: "tel", placeholder: "010-0000-0000" })}
              {field("address", "주소", { required: true, maxLength: 250, autoComplete: "street-address", placeholder: "도로명 또는 지번 주소와 상세 주소" })}
              {field("email", "이메일 (선택)", { type: "email", maxLength: 254, autoComplete: "email", placeholder: "example@email.com" })}
              {kind === "increase" && field("member_no", "조합원 번호", { required: true, maxLength: 30 })}
            </div>
            {kind !== "withdraw" ? <>
              <h4 className="membership-fields-heading">출자금</h4>
              <div className="membership-field-list">
                {eligibleForReduction && policy && <div className="membership-field-row">
                  <span className="membership-field-label">우대 출자금</span>
                  <div className="membership-field-control">
                    <p>대상 · {reducedContributionGroups}</p>
                    {check("reduced_contribution", `우대 출자금 적용 신청 (최소 ${won(policy.reduced_join_minimum)})`, false)}
                  </div>
                </div>}
                <div className="membership-field-row">
                  <span className="membership-field-label">금액 선택</span>
                  <div className="membership-field-control">
                    <div className="membership-contribution-guide">
                      <p>{kind === "join" ? "가입할 때 납부할 출자금" : "기존 출자금에 추가할 금액"}을 고르거나 아래 입력칸에 직접 적어 주세요.</p>
                      {kind === "join" && minimumContribution !== undefined && <p>신청 가능한 최소 금액은 <strong>{won(minimumContribution)}</strong>입니다.</p>}
                      <p>{kind === "join"
                        ? "출자금은 조합 운영에 쓰이는 자본금입니다. 사무국에서 납부를 확인한 뒤 가입 승인 절차를 진행합니다."
                        : "사무국에서 납부를 확인한 뒤 추가 출자금을 기존 출자금 잔액에 반영합니다."}</p>
                    </div>
                    <div className="membership-amount-options" role="group" aria-label="출자금 선택">
                      {contributionOptions.filter((value) => value <= maximumContribution).map((value) => (
                        <button key={value} type="button" aria-pressed={Number(form.amount) === value} onClick={() => setForm({ ...form, amount: String(value) })}>
                          {won(value)}
                        </button>
                      ))}
                      <button type="button" onClick={() => contributionInput.current?.focus()}>직접 입력</button>
                    </div>
                  </div>
                </div>
                {field("amount", "신청 출자금 (원)", { type: "number", required: true, min: kind === "join" ? minimumContribution : 1, max: maximumContribution, step: 1 })}
                <div className="membership-field-row">
                  <span className="membership-field-label">납부 안내</span>
                  <div className="membership-field-control membership-field-payment">
                    <p><strong>{contributionAccount}</strong> · 예금주 {contributionAccountHolder}</p>
                    <p>출자금은 계좌로 직접 입금해 주세요. {kind === "join"
                      ? "입금 확인 후 최종 가입 처리됩니다."
                      : "입금 확인 후 추가 출자금이 반영됩니다."}</p>
                    <button type="button" className={secondary} onClick={copyContributionAccount}>계좌번호 복사</button>
                    <span role="status">{copyStatus}</span>
                  </div>
                </div>
              </div>
              <fieldset className="membership-withdrawal-confirmation">
                <legend>탈퇴·환급 안내 확인 <span aria-hidden="true">*</span></legend>
                <p>탈퇴한 회계연도의 다음 회계연도부터 정관에 따라 출자금 환급을 청구할 수 있습니다. 구체적인 절차와 일정은 사무국에서 안내합니다.</p>
                <a href="https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029597843" target="_blank" rel="noreferrer">협동조합 기본법 제89조 제1항</a>
                <div className="membership-confirmation-options">
                  <label><input type="radio" name="withdrawal-acknowledgement" required checked={form.withdrawal_acknowledged === true} onChange={() => setForm({ ...form, withdrawal_acknowledged: true })} /> 동의</label>
                  <label><input type="radio" name="withdrawal-acknowledgement" required checked={form.withdrawal_acknowledged === false} onChange={() => setForm({ ...form, withdrawal_acknowledged: false })} /> 미동의</label>
                </div>
              </fieldset>
              <div className="membership-field-list">
                {field("depositor", "입금자 이름", { required: true, maxLength: 100 })}
                <div className="membership-field-row">
                  <span className="membership-field-label">입금 안내 확인 <span aria-hidden="true">*</span></span>
                  <div className="membership-field-control">
                    {check("payment_acknowledged", `출자금은 계좌로 직접 입금합니다. ${contributionAccount} · 예금주 ${contributionAccountHolder}`)}
                  </div>
                </div>
              </div>
            </> : <>
              <h4 className="membership-fields-heading">탈퇴 사유 정보</h4>
              <div className="membership-field-list">
                <div className="membership-field-row">
                  <span className="membership-field-label" id={`${fieldPrefix}-withdrawal-reasons-label`}>탈퇴 사유 <span aria-hidden="true">*</span></span>
                  <fieldset id={`${fieldPrefix}-withdrawal-reasons`} className="membership-field-control" aria-labelledby={`${fieldPrefix}-withdrawal-reasons-label`}>
                    <p className="text-sm">해당하는 항목을 하나 이상 선택해 주세요.</p>
                    <div className="membership-confirmation-options">
                      {withdrawalReasons.map((reason) => <label key={reason}>
                        <input type="checkbox" checked={form.withdrawal_reasons.includes(reason)} onChange={(event) => setForm({
                          ...form,
                          withdrawal_reasons: event.target.checked ? [...form.withdrawal_reasons, reason] : form.withdrawal_reasons.filter((item) => item !== reason),
                        })} /> {reason}
                      </label>)}
                    </div>
                    {form.withdrawal_reasons.includes("기타") && <textarea className={`${inputStyle} mt-4 min-h-24`}
                      aria-label="기타 탈퇴 사유 (선택)" placeholder="기타 탈퇴 사유를 적어 주세요 (선택)" maxLength={500}
                      value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />}
                  </fieldset>
                </div>
              </div>
              <h4 className="membership-fields-heading">출자금 처리</h4>
              <div className="membership-field-list">
                {field("reported_balance", "누적 출자금 (선택)", { type: "number", min: 0, max: maximumContribution, step: 1, placeholder: "알고 계신 경우 입력해 주세요 (원)" })}
                <div className="membership-field-row">
                  <span className="membership-field-label" id={`${fieldPrefix}-refund-mode`}>출자금 처리 방법 <span aria-hidden="true">*</span></span>
                  <fieldset className="membership-field-control membership-refund-options" aria-labelledby={`${fieldPrefix}-refund-mode`}>
                    {Object.entries(refundOptions).map(([value, name]) => <div key={value}>
                      <label>
                        <input type="radio" name="refund-mode" required checked={form.refund_mode === value}
                          onChange={() => setForm({ ...form, refund_mode: value })} />
                        {name}
                      </label>
                      {value === "donate" && <p className="mt-1 pl-5 text-sm">후원금 사용처와 기부금 영수증 발급 여부는 사무국에서 안내합니다.</p>}
                    </div>)}
                    <p>정확한 누적 출자금과 최종 환급·후원 금액은 사무국 확인 후 정해집니다. 위 선택만으로 후원이 확정되지는 않습니다.</p>
                  </fieldset>
                </div>
                {form.refund_mode === "partial" && field("refund_amount", "요청 환급액 (원)", { type: "number", required: true, min: 1, max: 100000000 })}
                <div className="membership-field-row">
                  <span className="membership-field-label">환급계좌</span>
                  <div className="membership-field-control"><p>온라인 신청에서 수집하지 않습니다. 접수 후 사무국에서 별도로 안내합니다.</p></div>
                </div>
              </div>
              <fieldset className="membership-withdrawal-confirmation">
                <legend>출자금 환급 안내</legend>
                <ol className="mb-2 list-decimal space-y-1 pl-5">
                  <li>탈퇴한 회계연도의 다음 회계연도부터 정관에 따라 출자금 환급을 청구할 수 있습니다.</li>
                  <li>조합에 채무가 남아 있으면 모두 갚을 때까지 환급이 정지될 수 있습니다.</li>
                </ol>
                <a href="https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029597843" target="_blank" rel="noreferrer">협동조합 기본법 제89조</a>
                {check("refund_acknowledged", "[필수] 출자금 환급 청구 안내를 확인했습니다.")}
              </fieldset>
              <p className="text-center text-sm font-semibold">본인은 (가칭)G온돌봄에서 탈퇴하며, 출자금을 선택한 방법으로 처리해 주시기 바랍니다.</p>
              <div className="membership-field-list">
                {field("requested_on", "신청일", { type: "date", required: true, min: "1900-01-01", max: seoulDate() })}
              </div>
            </>}
            <h4 className="membership-fields-heading">신청인 서명</h4>
            <fieldset className="membership-signature-method">
              <legend>본인 서명이 필요합니다.</legend>
              <div className="membership-confirmation-options">
                <label><input type="radio" name="signature-method" checked={signatureMethod === "draw"} onChange={() => setSignatureMethod("draw")} /> 직접 서명</label>
                <label><input type="radio" name="signature-method" checked={signatureMethod === "type"} onChange={() => setSignatureMethod("type")} /> 이름 입력</label>
              </div>
            </fieldset>
            {useDrawnSignature
              ? <MembershipSignature value={signaturePath} onChange={setSignaturePath} />
              : <div className="membership-field-list">
                {field("signature", "신청인 서명 (이름 입력)", { required: true, maxLength: 100 })}
              </div>}
          </>}
          {step === 3 && <>
            <p className="text-sm text-[#496358]">제출하기 전에 신청 종류와 입력하신 정보를 확인해 주세요.</p>
            <dl className="membership-application-details membership-application-summary">
              {[
                ["신청 종류", membershipKinds[kind]], ["신청인", form.name], ["조합원 유형", form.member_type === "individual" ? "개인" : "법인·단체"],
                ...(form.member_type === "individual" ? [["생년월일", form.birth_date]] : [["법인·단체", form.organization], ["등록번호", form.registration]]),
                ["연락처", form.phone], ["주소", form.address], ["이메일", form.email],
                ...(kind === "increase" ? [["조합원 번호", form.member_no]] : []),
                ...(policy && eligibleForReduction && form.reduced_contribution && Number(form.amount) < policy.join_minimum ? [["우대 출자금 적용", "신청"]] : []),
                ...(kind !== "withdraw" ? [["출자금", won(Number(form.amount))], ["입금자", form.depositor]]
                  : [["조합원 연번", form.member_no], ["조합 가입일", form.member_joined_on],
                    ["탈퇴 사유", form.withdrawal_reasons.join(", ")], ["기타 내용", form.withdrawal_reasons.includes("기타") ? form.reason : ""],
                    ["출자금 처리", refundOptions[form.refund_mode as keyof typeof refundOptions]],
                    ...(form.reported_balance !== "" ? [["누적 출자금 (신청인 기재)", won(Number(form.reported_balance))]] : []),
                    ...(form.refund_mode === "partial" ? [["요청 환급액", won(Number(form.refund_amount))]] : []),
                    ["환급 안내", "확인함"], ["신청일", form.requested_on]]),
                ...(kind !== "withdraw" ? [["탈퇴·환급 안내", "확인함"], ["입금 안내", "확인함"]] : []),
                ["신청인 서명", useDrawnSignature ? `${form.name} (손글씨 서명)` : form.signature],
              ].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="font-bold">{label}</dt><dd className="mt-1 break-words">{value}</dd></div>)}
            </dl>
            {canReceiveReceiptSms && <div className="membership-consent-list">
              {check("receipt_sms_requested", "[선택] 입력한 휴대전화로 접수번호를 문자로 받겠습니다.", false)}
              <p className="px-3 pb-3 text-sm">문자 발송을 위해 휴대전화 번호와 접수번호를 문자 발송 서비스(SOLAPI)에 전달합니다.</p>
            </div>}
          </>}
          {problem && <p role="alert" className="text-sm font-semibold text-red-800">{problem}</p>}
          <div className="membership-form-actions">
            {step > 0 ? <button className={secondary} disabled={busy} type="button" onClick={() => go(step - 1)}><ArrowLeft size={16} /> 이전</button> : null}
            <button className={step < 3 ? `${primary} membership-button-next` : primary} disabled={busy || (step === 0 && !policy?.accepting)}>
              {busy ? "접수 중…" : step === 3 ? (kind === "withdraw" ? "탈퇴 신청하기" : "신청서 제출") : "다음 단계"} <ArrowRight size={16} />
            </button>
          </div>
        </form>}
    </div>
  </div>;
}

function ReceiptCard({ receipt }: { receipt: MembershipReceipt }) {
  const smsMessage = {
    accepted: "접수번호 문자 발송을 요청했어요. 문자함을 확인해 주세요.",
    pending: "접수번호 문자 발송을 요청했어요.",
    failed: "접수번호 문자를 보내지 못했어요.",
    unknown: "접수번호 문자 발송 여부를 확인하지 못했어요.",
    unavailable: "현재 접수번호 문자 발송을 이용할 수 없어요.",
  };
  return <div className="space-y-5" role="status">
    <CircleCheck size={32} className="text-[#327156]" aria-hidden="true" />
    <dl className="membership-application-details membership-application-summary">
      <div><dt className="font-bold">신청 종류</dt><dd>{membershipKinds[receipt.kind]}</dd></div>
      <div><dt className="font-bold">접수번호</dt><dd className="select-all font-mono">{receipt.receipt}</dd></div>
      <div><dt className="font-bold">접수일</dt><dd>{dateLabel(receipt.created_at)}</dd></div>
    </dl>
    {receipt.receipt_sms_status && <p className="text-sm leading-relaxed">{smsMessage[receipt.receipt_sms_status]}</p>}
    <p className="text-sm leading-relaxed">사무국에 문의하실 때 사용할 수 있도록 접수번호를 보관해 주세요.</p>
  </div>;
}
