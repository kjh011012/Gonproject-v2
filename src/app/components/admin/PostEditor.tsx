import { cloneElement, useEffect, useId, useRef, useState } from "react";
import type { ReactElement } from "react";
import { toast } from "sonner";
import { mediaUrl, POST_CATEGORIES, POST_STATUS_LABELS, postApi, postForm } from "../../lib/api/posts";
import type { AdminPost, Board, PostForm } from "../../lib/api/posts";
import { AdminModal } from "./AdminModal";

export const fieldClass = "w-full px-3 py-2 rounded-lg bg-[#F8F9FC] border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F6B78]/20";

export function Field({ label, children }: { label: string; children: ReactElement<{ id?: string }> }) {
  const id = useId();
  return <div className="space-y-1">
    <label htmlFor={id} className="block text-xs font-semibold text-gray-500">{label}</label>
    {cloneElement(children, { id })}
  </div>;
}

export function ListFeedback({ loading, error, empty, retry }: {
  loading: boolean; error: string; empty: boolean; retry: () => void;
}) {
  if (error) return <p role="alert" className="px-4 py-3 text-sm text-red-700">{error} <button onClick={retry} className="underline">다시 시도</button></p>;
  if (loading) return <p role="status" className="px-4 py-3 text-sm text-gray-500">불러오는 중…</p>;
  return empty ? <p className="px-4 py-8 text-sm text-gray-500 text-center">표시할 게시물이 없습니다.</p> : null;
}

export function PostPagination({ page, pages, total, onChange }: {
  page: number; pages: number; total: number; onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 text-xs text-gray-500">
      <span>{total}건</span>
      {pages > 1 && <nav aria-label="게시물 페이지" className="flex items-center gap-3">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="underline disabled:opacity-40">이전</button>
        <span>{page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => onChange(page + 1)} className="underline disabled:opacity-40">다음</button>
      </nav>}
    </div>
  );
}

export function usePostEditor(board: Board, search: string, status?: string, month?: string) {
  const [items, setItems] = useState<AdminPost[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<AdminPost | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => postForm(board));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const detailRequest = useRef(0);
  const pending = useRef(false);

  const reload = () => setRevision((value) => value + 1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const { data, meta } = await postApi.adminList(board, { q: search, page, status, month });
        if (!active) return;
        if (page > 1 && page > (meta?.totalPages ?? 0)) {
          setPage(Math.max(1, meta?.totalPages ?? 0));
          return;
        }
        setItems(data);
        setTotal(meta?.total ?? data.length);
        setPages(meta?.totalPages ?? 1);
      } catch (err) {
        if (active) {
          setItems([]);
          setError(err instanceof Error ? err.message : "목록을 불러올 수 없습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 180 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [board, search, page, revision, status, month]);

  function close() {
    if (pending.current || uploading) return;
    detailRequest.current++;
    setSelected(null);
    setEditing(false);
    setActionError("");
  }

  function startNew(item?: AdminPost) {
    detailRequest.current++;
    setSelected(null);
    setForm(postForm(board, item ? { ...item, status: "draft" } : undefined));
    setActionError("");
    setEditing(true);
  }

  async function open(id: number, edit = false, copy = false) {
    const request = ++detailRequest.current;
    try {
      const { data } = await postApi.adminDetail(board, id);
      if (request !== detailRequest.current) return;
      if (copy) {
        startNew(data);
      } else {
        setSelected(data);
        setForm(postForm(board, data));
        setActionError("");
        setEditing(edit);
      }
    } catch (err) {
      if (request === detailRequest.current) toast.error(err instanceof Error ? err.message : "게시물을 불러올 수 없습니다.");
    }
  }

  async function save(statusOverride?: PostForm["status"]) {
    if (pending.current || uploading) return;
    if (!form.title.trim()) {
      setActionError("제목을 입력하세요.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setActionError("");
    try {
      await postApi.save(board, { ...form, status: statusOverride ?? form.status }, selected?.id);
      setSelected(null);
      setEditing(false);
      setPage(1);
      reload();
      toast.success("게시물을 저장했습니다.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "저장하지 못했습니다.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function remove() {
    if (!selected || pending.current || uploading) return;
    pending.current = true;
    setBusy(true);
    try {
      await postApi.remove(board, selected.id);
      setConfirmDelete(false);
      setSelected(null);
      setEditing(false);
      reload();
      toast.success("게시물을 삭제했습니다.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "삭제하지 못했습니다.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return {
    items, page, pages, total, loading, error, setPage, reload,
    selected, editing, form, setForm, busy, uploading, setUploading, actionError,
    close, startNew, open, save, remove, confirmDelete, setConfirmDelete,
  };
}

export type PostEditor = ReturnType<typeof usePostEditor>;

export function PostDeleteDialog({ editor }: { editor: PostEditor }) {
  return <AdminModal keyboardDialog open={editor.confirmDelete} title="게시물 삭제" size="sm"
    onClose={() => { if (!editor.busy) editor.setConfirmDelete(false); }}
    footer={<>
      <button disabled={editor.busy} onClick={() => editor.setConfirmDelete(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm">취소</button>
      <button disabled={editor.busy} onClick={() => void editor.remove()} className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm">삭제 확인</button>
    </>}>
    <p className="text-sm">‘{editor.selected?.title}’ 게시물을 삭제하시겠습니까?</p>
  </AdminModal>;
}

export function PostFileField({ editor, field, label }: {
  editor: PostEditor;
  field: "cover_upload" | "attachment_upload" | "extra_image";
  label: string;
}) {
  const [error, setError] = useState("");
  const id = editor.form[field];
  const kind = field === "attachment_upload" ? "attachment" : "image";
  async function upload(file: File) {
    setError("");
    if (file.size > 8 * 1024 * 1024) {
      setError("파일은 8MB 이하여야 합니다.");
      return;
    }
    editor.setUploading(true);
    try {
      const { data } = await postApi.upload(file, kind);
      editor.setForm((previous) => ({ ...previous, [field]: data.id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일을 업로드하지 못했습니다.");
    } finally {
      editor.setUploading(false);
    }
  }

  return <div>
    <Field label={label}>
      <input type="file" accept={kind === "image" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"}
        disabled={editor.busy || editor.uploading}
        className={fieldClass} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void upload(file);
        }} />
    </Field>
    {id && <div className="flex gap-3 text-xs mt-1">
      <a href={mediaUrl(id, true)} target="_blank" rel="noreferrer" className="underline">첨부된 파일 보기</a>
      <button type="button" disabled={editor.busy || editor.uploading} onClick={() =>
        editor.setForm((previous) => ({ ...previous, [field]: null }))} className="text-red-700">파일 제거</button>
    </div>}
    {error && <p role="alert" className="text-xs text-red-700 mt-1">{error}</p>}
  </div>;
}

export function PostSharedFields({ editor, board, notice = false }: { editor: PostEditor; board: Board; notice?: boolean }) {
  const { form, setForm } = editor;
  function change<K extends keyof PostForm>(key: K, value: PostForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }
  return <>
    <div className="grid grid-cols-2 gap-3">
      <Field label="분류"><select className={fieldClass} value={form.category} onChange={(e) => change("category", e.target.value)}>
        {POST_CATEGORIES[board].map((category) => <option key={category}>{category}</option>)}
      </select></Field>
      <Field label="게시물 유형"><select className={fieldClass} value={form.kind} onChange={(e) => change("kind", e.target.value as PostForm["kind"])}>
        <option value="general">일반</option><option value="video">영상</option>
      </select></Field>
    </div>
    {form.kind === "video" && <Field label="YouTube 영상 주소"><input className={fieldClass} value={form.video_id} onChange={(e) => change("video_id", e.target.value)} /></Field>}
    {!notice && <Field label="커버 이미지 URL"><input className={fieldClass} placeholder="https://…" value={form.cover_url} onChange={(e) => change("cover_url", e.target.value)} /></Field>}
    <PostFileField editor={editor} field="cover_upload" label="커버 이미지 업로드" />
    <PostFileField editor={editor} field="extra_image" label="본문 이미지 업로드" />
    <PostFileField editor={editor} field="attachment_upload" label="첨부파일 업로드" />
    {!notice && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_pinned} onChange={(e) => change("is_pinned", e.target.checked)} />상단 고정</label>}
    {board === "events" && <>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.show_on_home} onChange={(e) => change("show_on_home", e.target.checked)} />메인 노출</label>
      {form.show_on_home && <Field label="메인 노출 순서"><input type="number" min="0" max="65535" className={fieldClass} value={form.home_order} onChange={(e) => change("home_order", e.target.valueAsNumber || 0)} /></Field>}
    </>}
  </>;
}

export function ScheduleField({ editor }: { editor: PostEditor }) {
  if (editor.form.status !== "scheduled") return null;
  const value = editor.form.scheduled_for
    ? new Date(new Date(editor.form.scheduled_for).getTime() + 9 * 3600000).toISOString().slice(0, 16)
    : "";
  return <Field label="공개 예약 일시 (한국시간)">
    <input type="datetime-local" className={fieldClass} value={value} onChange={(event) => {
      const date = event.target.value;
      editor.setForm((previous) => ({ ...previous, scheduled_for: date ? date + ":00+09:00" : null }));
    }} />
  </Field>;
}

export function PanelPostForm({ board, editor }: { board: "events" | "media-docs" | "coop-stories"; editor: PostEditor }) {
  const { form, setForm } = editor;
  function text(key: keyof PostForm, label: string, type = "text") {
    const value = String(form[key] ?? "");
    const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((previous) => ({ ...previous, [key]: type === "date" ? event.target.value || null : event.target.value }));
    return <Field label={label}>{type === "textarea"
      ? <textarea className={fieldClass} rows={3} value={value} onChange={onChange} />
      : <input className={fieldClass} type={type} value={value} onChange={onChange} maxLength={key === "title" ? 200 : undefined} required={key === "title"} />
    }</Field>;
  }

  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void editor.save(); }}>
    {text("title", "제목")}
    {text("summary_normal", "요약 (일반)", "textarea")}
    {text("summary_senior", "요약 (어르신)", "textarea")}
    {text("content_normal", "본문 (일반)", "textarea")}
    {text("content_senior", "본문 (어르신)", "textarea")}
    {board === "events" ? <>
      <div className="grid grid-cols-2 gap-3">{text("event_date", "날짜", "date")}{text("event_time", "시간")}</div>
      {text("location", "장소")}
      <Field label="모집 상태"><select className={fieldClass} value={form.recruit_status}
        onChange={(event) => setForm({ ...form, recruit_status: event.target.value as PostForm["recruit_status"] })}>
        <option>안내만</option><option>모집중</option><option>마감</option>
      </select></Field>
    </> : <>
      {text("source", board === "coop-stories" ? "작성자" : "출처")}
      {board === "media-docs" && text("report_date", "발행일", "date")}
      {text("external_url", "원문 URL", "url")}
    </>}
    <Field label="게시 상태"><select className={fieldClass} value={form.status}
      onChange={(event) => setForm({ ...form, status: event.target.value as PostForm["status"] })}>
      {Object.entries(POST_STATUS_LABELS).filter(([key]) => key !== "archived" || key === form.status)
        .map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></Field>
    <ScheduleField editor={editor} />
    <PostSharedFields editor={editor} board={board} />
    {editor.actionError && <p role="alert" className="text-sm text-red-700">{editor.actionError}</p>}
    <div className="flex gap-2 pt-2">
      <button type="button" onClick={editor.close} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-600">취소</button>
      <button type="submit" disabled={editor.busy || editor.uploading} className="flex-1 py-2 rounded-lg bg-[#1F6B78] text-white text-sm disabled:opacity-60">
        {editor.uploading ? "업로드 중…" : editor.busy ? "저장 중…" : "저장"}
      </button>
    </div>
  </form>;
}
