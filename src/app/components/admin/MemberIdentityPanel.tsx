import { useEffect, useState, type FormEvent } from "react";
import { PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { AdminReverifyDialog } from "./AdminReverifyDialog";
import { useAdminAction } from "../layouts/AdminLayout";

const path = "/admin/membership/identity";
const input = "min-h-9 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm";
const button = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50";
type Link = { id: string; status: "issued" | "claimed" | "approved" | "revoked"; expires_at: string };
type Attachment = { id: string; media_type: string; created_at: string };
type FileRequest = { id: string; file_id: string; approved_at: string | null; consumed_at: string | null; rejected_at: string | null; active: boolean };
type RecordEntry = { id: string; data: { kind: string; reference: string; state: string } };
const states = { issued: "코드 발급", claimed: "승인 대기", approved: "연결 완료", revoked: "해제" };
const recordNames: Record<string, string> = {
  household: "가구원 관계", consent: "동의 증빙", admin_note: "관리자 기록", enrollment_evidence: "가입일 근거",
};

export function MemberIdentityPanel({ number, close }: { number: string; close: () => void }) {
  const canUpdate = useAdminAction("/admin/members", "update");
  const canApprove = useAdminAction("/admin/members", "approve");
  const canUpload = useAdminAction("/admin/members", "upload");
  const canDelete = useAdminAction("/admin/members", "delete");
  const canDownload = useAdminAction("/admin/members", "download");
  const [links, setLinks] = useState<Link[]>([]);
  const [records, setRecords] = useState<RecordEntry[]>([]);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [requests, setRequests] = useState<FileRequest[]>([]);
  const [download, setDownload] = useState<string>();
  const [proof, setProof] = useState<string>();
  const [kind, setKind] = useState("admin_note");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const memberPath = `${path}/members/${number}`;

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<Link[]>(memberPath + "/links", {}, PHASE1_API_BASE_URL),
      requestJson<RecordEntry[]>(memberPath + "/records", {}, PHASE1_API_BASE_URL),
      requestJson<Attachment[]>(memberPath + "/files", {}, PHASE1_API_BASE_URL),
      canDownload ? requestJson<FileRequest[]>(memberPath + "/file-downloads", {}, PHASE1_API_BASE_URL) : Promise.resolve(undefined),
    ]).then(([loadedLinks, loadedRecords, loadedFiles, loadedRequests]) => {
      if (active) {
        setLinks(loadedLinks.data);
        setRecords(loadedRecords.data);
        setFiles(loadedFiles.data);
        setRequests(loadedRequests?.data ?? []);
      }
    }).catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [memberPath, canDownload]);

  async function act(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "저장할 수 없습니다.");
    } finally {
      setBusy(false);
    }
  }

  function post<T>(subpath: string, data?: unknown) {
    return requestJson<T>(subpath, {
      method: "POST", body: data ? JSON.stringify(data) : undefined,
    }, PHASE1_API_BASE_URL);
  }

  async function refreshRequests() {
    setRequests((await requestJson<FileRequest[]>(memberPath + "/file-downloads", {}, PHASE1_API_BASE_URL)).data);
  }

  async function downloadFile(id: string, proof: string) {
    const response = await fetch(`${PHASE1_API_BASE_URL}${path}/file-downloads/${id}/download`, {
      method: "POST", credentials: "include", cache: "no-store", headers: { "X-Admin-Reverify": proof },
    });
    const type = response.headers.get("content-type");
    if (!response.ok || (type !== "image/png" && type !== "image/jpeg")) {
      const failure = await response.json().catch(() => null);
      throw new Error(failure?.error?.message ?? "승인된 보호 첨부를 내려받을 수 없습니다.");
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = type === "image/png" ? "member-file.png" : "member-file.jpeg";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    await refreshRequests();
  }

  function issue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    void act(async () => {
      const { data } = await post<{ code: string }>(memberPath + "/proof", fields);
      setProof(data.code);
      form.reset();
      setLinks((await requestJson<Link[]>(memberPath + "/links", {}, PHASE1_API_BASE_URL)).data);
    });
  }

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    void act(async () => {
      await post(memberPath + "/records", fields);
      form.reset();
      setKind("admin_note");
      setRecords((await requestJson<RecordEntry[]>(memberPath + "/records", {}, PHASE1_API_BASE_URL)).data);
    });
  }

  return <Sheet open onOpenChange={(value) => { if (!value && !busy) close(); }}>
    <SheetContent side="right" closeLabel="닫기" className="w-full overflow-y-auto bg-white sm:max-w-lg">
      <SheetHeader><SheetTitle>가상 조합원 기록</SheetTitle><SheetDescription>{number}</SheetDescription></SheetHeader>
      <div className="space-y-6 px-4 pb-8">
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">계정 연결</h3>
            <button className={button} disabled={busy} onClick={() => void act(async () => {
              setLinks((await requestJson<Link[]>(memberPath + "/links", {}, PHASE1_API_BASE_URL)).data);
            })}>연결 상태 새로고침</button>
          </div>
          {canUpdate && <form className="space-y-2" onSubmit={issue}>
            <label className="grid gap-1 text-sm">확인한 가상 계정 ID
              <input className={input} name="account" pattern="[a-f0-9]{32}" required />
            </label>
            <label className="grid gap-1 text-sm">본인 확인 근거
              <input className={input} name="reference" maxLength={400} required />
            </label>
            <button className={button} disabled={busy}>본인 확인 코드 발급</button>
          </form>}
          {proof && <p role="status" className="break-all rounded bg-slate-100 p-2 font-mono text-sm">{proof}</p>}
          <ul className="divide-y rounded-lg border border-slate-200">
            {links.map((link) => <li key={link.id} className="flex items-center justify-between gap-1 p-2 text-sm">
              <span>{states[link.status]}</span>
              <div className="flex gap-2">
                {canApprove && (link.status === "claimed" || link.status === "approved") && <button
                  className={button} disabled={busy} onClick={() => void act(async () => {
                    await post(`${path}/links/${link.id}/${link.status === "claimed" ? "approve" : "revoke"}`);
                    setProof(undefined);
                    setLinks((await requestJson<Link[]>(memberPath + "/links", {}, PHASE1_API_BASE_URL)).data);
                  })}>{link.status === "claimed" ? "연결 승인" : "연결 해제"}</button>}
              </div>
            </li>)}
          </ul>
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">동의·가구원·관리자 기록</h3>
          {canUpdate && <form onSubmit={record} className="space-y-2">
            <label className="grid gap-1 text-sm">기록 유형
              <select className={input} name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
                {Object.entries(recordNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">확인 상태
              <select className={input} name="state"><option value="unverified">미확인</option><option value="verified">확인 완료</option></select>
            </label>
            <label className="grid gap-1 text-sm">근거 또는 기록
              <input className={input} name="reference" required maxLength={400} />
            </label>
            {kind === "household" && <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm">가구원 조합원 번호
                <input className={input} name="related_member_no" pattern="T-[0-9A-F]{12}" required />
              </label>
              <label className="grid gap-1 text-sm">관계<input className={input} name="relationship" maxLength={80} required /></label>
            </div>}
            {kind === "consent" && <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm">처리 목적<input className={input} name="purpose" maxLength={80} required /></label>
              <label className="grid gap-1 text-sm">문서 버전<input className={input} name="consent_version" maxLength={80} required /></label>
            </div>}
            {(kind === "consent" || kind === "household") &&
              <label className="grid gap-1 text-sm">처리 근거<input className={input} name="basis" maxLength={80} required /></label>}
            <button className={button} disabled={busy}>기록 저장</button>
          </form>}
          <ul className="divide-y rounded-lg border border-slate-200">
            {records.map((row) => <li className="p-2 text-sm" key={row.id}>
              <strong>{recordNames[row.data.kind]}</strong> · {row.data.reference}
            </li>)}
          </ul>
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">보호 첨부</h3>
          {canDownload && <button className={button} disabled={busy} onClick={() => void act(refreshRequests)}>다운로드 요청 새로고침</button>}
          {canUpload && <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const file = new FormData(form).get("attachment");
            if (!(file instanceof File) || !file.size) return;
            void act(async () => {
              await requestJson(memberPath + "/files", {
                method: "POST", body: file, headers: { "Content-Type": file.type },
              }, PHASE1_API_BASE_URL);
              form.reset();
              setFiles((await requestJson<Attachment[]>(memberPath + "/files", {}, PHASE1_API_BASE_URL)).data);
            });
          }}>
            <label className="grid gap-1 text-sm">가상 보호 이미지
              <input name="attachment" type="file" accept="image/png,image/jpeg" required />
            </label>
            <button className={button} disabled={busy}>보호 첨부 추가</button>
          </form>}
          <ul className="divide-y rounded-lg border border-slate-200">
            {files.map((file) => <li className="space-y-2 p-2 text-sm" key={file.id}>
              <div className="flex items-center justify-between gap-2">
              <span>{file.media_type} · {file.created_at.slice(0, 10)}</span>
              {canDelete && <button className={button} disabled={busy} onClick={() => void act(async () => {
                await post(`${memberPath}/files/${file.id}/trash`);
                setFiles((values) => values.filter((value) => value.id !== file.id));
              })}>휴지통으로 이동</button>}
              </div>
              {canDownload && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const reason = new FormData(form).get("reason");
                void act(async () => {
                  await post(`${memberPath}/files/${file.id}/requests`, { reason });
                  form.reset();
                  await refreshRequests();
                });
              }}>
                <input className={input} name="reason" aria-label="다운로드 사용 목적" placeholder="다운로드 사용 목적" minLength={3} maxLength={250} required />
                <button className={button} disabled={busy}>다운로드 승인 요청</button>
              </form>}
              {requests.filter((item) => item.file_id === file.id).map((item) => <div key={item.id} className="flex justify-between">
                <span>{item.rejected_at ? "반려" : item.consumed_at ? "다운로드 완료" : !item.active ? "만료" : item.approved_at ? "승인 완료" : "승인 대기"}</span>
                {canDownload && item.active && item.approved_at && !item.consumed_at &&
                  <button className={button} onClick={() => setDownload(item.id)}>보호 첨부 다운로드</button>}
              </div>)}
            </li>)}
          </ul>
        </section>
      </div>
      {download && <AdminReverifyDialog purpose="exports" onClose={() => setDownload(undefined)} onVerified={(proof) => downloadFile(download, proof)} />}
    </SheetContent>
  </Sheet>;
}
