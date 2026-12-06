import { useState } from "react";
import { PostViews } from "../../components/PostViews";
import { Plus, Search, Edit2, Eye, Pin, ImageIcon, Monitor, Smartphone, Loader2 } from "lucide-react";
import { StatusBadge, Badge } from "../../components/admin/AdminBadge";
import { AdminModal } from "../../components/admin/AdminModal";
import { ListFeedback, PostDeleteDialog, PostPagination, PostSharedFields, ScheduleField, usePostEditor } from "../../components/admin/PostEditor";
import { mediaUrl } from "../../lib/api/posts";
import type { PostStatus } from "../../lib/api/posts";

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "전체" },
  { value: "published", label: "게시" },
  { value: "draft", label: "초안" },
  { value: "scheduled", label: "예약" },
  { value: "hidden", label: "숨김" },
  { value: "archived", label: "보관" },
];

const STATUS_LABELS: Record<string, string> = {
  draft: "초안",
  scheduled: "예약",
  published: "게시",
  hidden: "숨김",
  archived: "보관",
};

function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("ko-KR");
}

export function AdminNotices() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [previewMode, setPreviewMode] = useState<"normal" | "senior">("normal");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const editor = usePostEditor("notices", search, statusFilter);
  const { items, selected: editing, form, setForm, busy: saving, uploading, actionError } = editor;
  const [previewOnly, setPreviewOnly] = useState(false);
  const editorOpen = editor.editing || Boolean(editing);
  const cover = form.cover_upload ? mediaUrl(form.cover_upload, true) : form.cover_url;

  return (
    <div className="space-y-4 max-w-[1200px]">
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); editor.setPage(1); }}
              aria-label="공지 검색"
              placeholder="공지 검색..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F6B78]/20"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s.value || "all"}
                onClick={() => { setStatusFilter(s.value); editor.setPage(1); }}
                className={`px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                  statusFilter === s.value ? "bg-[#1F6B78] text-white" : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                }`}
                style={{ fontWeight: statusFilter === s.value ? 600 : 400 }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => { setPreviewOnly(false); editor.startNew(); }}
          className="px-4 py-2 rounded-lg bg-[#1F6B78] text-white text-sm flex items-center gap-1.5 cursor-pointer"
          style={{ fontWeight: 600 }}
        >
          <Plus size={16} /> 공지 작성
        </button>
      </div>

      <ListFeedback loading={editor.loading} error={editor.error} empty={!items.length} retry={editor.reload} />

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F8F9FA]">
            <tr>
              <th className="text-left px-4 py-3 text-xs text-gray-400" style={{ fontWeight: 600 }}>유형</th>
              <th className="text-left px-4 py-3 text-xs text-gray-400" style={{ fontWeight: 600 }}>제목</th>
              <th className="text-left px-4 py-3 text-xs text-gray-400 hidden md:table-cell" style={{ fontWeight: 600 }}>상태</th>
              <th className="text-left px-4 py-3 text-xs text-gray-400 hidden md:table-cell" style={{ fontWeight: 600 }}>등록일</th>
              <th className="text-left px-4 py-3 text-xs text-gray-400 hidden lg:table-cell" style={{ fontWeight: 600 }}>조회</th>
              <th className="text-left px-4 py-3 text-xs text-gray-400" style={{ fontWeight: 600 }}>관리</th>
            </tr>
          </thead>
          <tbody>
            {!editor.loading && items.map((n) => (
              <tr key={n.id} className="border-t border-gray-50 hover:bg-[#F8F9FA]/50">
                <td className="px-4 py-3">
                  <Badge variant="primaryLight">{n.kind === "video" ? "영상" : n.category}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {n.isPinned && <Pin size={12} className="text-[#1F6B78] shrink-0" />}
                    <button onClick={() => { setPreviewOnly(true); void editor.open(n.id); }}
                      className="text-left text-[#111827] break-words" style={{ fontWeight: 500 }}>{n.title}</button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-gray-500 lg:hidden">
                    <span className="md:hidden">{formatDate(n.createdAt)}</span>
                    <PostViews count={n.viewCount} />
                  </div>
                </td>
                <td className="px-4 py-3 hidden md:table-cell"><StatusBadge status={statusLabel(n.status)} /></td>
                <td className="px-4 py-3 text-gray-400 hidden md:table-cell">{formatDate(n.createdAt)}</td>
                <td className="px-4 py-3 text-gray-400 hidden lg:table-cell"><PostViews count={n.viewCount} /></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setPreviewOnly(false); void editor.open(n.id, true); }}
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"
                      title="편집"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => {
                        setPreviewOnly(true);
                        void editor.open(n.id);
                        setPreviewMode("normal");
                      }}
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"
                      title="미리보기"
                    >
                      <Eye size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <PostPagination page={editor.page} pages={editor.pages} total={editor.total} onChange={editor.setPage} />
      </div>

      <AdminModal keyboardDialog
        open={editorOpen}
        onClose={editor.close}
        title={previewOnly ? "공지 상세" : editing ? "공지 수정" : "공지 작성"}
        size="lg"
        footer={
          <>
            {editing && !previewOnly && <button disabled={saving || uploading} onClick={() => editor.setConfirmDelete(true)} className="mr-auto text-sm text-red-700">삭제</button>}
            <button onClick={editor.close} className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 cursor-pointer">{previewOnly ? "닫기" : "취소"}</button>
            {previewOnly ? <button onClick={() => { setPreviewOnly(false); if (editing) void editor.open(editing.id, true); }} className="px-4 py-2 rounded-lg border text-sm">편집</button> : <>
            <button
              onClick={() => void editor.save("draft")}
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg border border-[#1F6B78] text-[#1F6B78] text-sm cursor-pointer disabled:opacity-60"
              style={{ fontWeight: 500 }}
            >
              {saving ? "저장 중..." : "초안 저장"}
            </button>
            <button
              onClick={() => void editor.save()}
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg bg-[#1F6B78] text-white text-sm cursor-pointer disabled:opacity-60"
              style={{ fontWeight: 600 }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : form.status === "published" ? "게시" : "저장"}
            </button>
            </>}
          </>
        }
      >
        <div className="space-y-4">
          {!previewOnly && <div className="space-y-4">
          <div>
            <label htmlFor="notice-title" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>제목 *</label>
            <input id="notice-title"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="공지 제목을 입력하세요"
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label htmlFor="notice-status" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>상태</label>
              <select id="notice-status"
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as PostStatus }))}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm"
              >
                {STATUS_OPTIONS.filter((s) => s.value).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label htmlFor="notice-cover-url" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>커버 이미지 URL</label>
              <input id="notice-cover-url"
                value={form.cover_url}
                onChange={(e) => setForm((prev) => ({ ...prev, cover_url: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="notice-summary-normal" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>요약 (일반)</label>
            <input id="notice-summary-normal"
              value={form.summary_normal}
              onChange={(e) => setForm((prev) => ({ ...prev, summary_normal: e.target.value }))}
              placeholder="일반 모드 요약"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm"
            />
          </div>

          <div>
            <label htmlFor="notice-summary-senior" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>요약 (어르신)</label>
            <input id="notice-summary-senior"
              value={form.summary_senior}
              onChange={(e) => setForm((prev) => ({ ...prev, summary_senior: e.target.value }))}
              placeholder="어르신 모드 요약"
              className="w-full px-3 py-2 rounded-lg bg-[#F2EBDD]/30 border border-[#E5D9C3] text-sm"
            />
          </div>

          <div>
            <label htmlFor="notice-content-normal" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>본문 (일반)</label>
            <textarea id="notice-content-normal"
              value={form.content_normal}
              onChange={(e) => setForm((prev) => ({ ...prev, content_normal: e.target.value }))}
              rows={4}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm resize-none"
            />
          </div>

          <div>
            <label htmlFor="notice-content-senior" className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 600 }}>본문 (어르신)</label>
            <textarea id="notice-content-senior"
              value={form.content_senior}
              onChange={(e) => setForm((prev) => ({ ...prev, content_senior: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] border border-gray-200 text-sm resize-none"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm((prev) => ({ ...prev, is_pinned: e.target.checked }))}
              className="accent-[#1F6B78]"
            />
            <span className="text-sm text-[#374151]">상단 고정</span>
          </label>

          <ScheduleField editor={editor} />
          <PostSharedFields board="notices" editor={editor} notice />
          </div>}

          {actionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{actionError}</div>
          )}

          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8F9FA] border-b border-gray-200">
              <span className="text-xs text-gray-500" style={{ fontWeight: 600 }}>고객 화면 미리보기</span>
              <div className="flex gap-2">
                <div className="flex gap-1 border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setPreviewMode("normal")}
                    className={`px-2.5 py-1 text-[11px] cursor-pointer ${previewMode === "normal" ? "bg-[#1F6B78] text-white" : "text-gray-500"}`}
                  >
                    일반
                  </button>
                  <button
                    onClick={() => setPreviewMode("senior")}
                    className={`px-2.5 py-1 text-[11px] cursor-pointer ${previewMode === "senior" ? "bg-[#67B89A] text-white" : "text-gray-500"}`}
                  >
                    어르신
                  </button>
                </div>
                <div className="flex gap-1 border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setPreviewDevice("desktop")}
                    className={`p-1 cursor-pointer ${previewDevice === "desktop" ? "bg-gray-200" : ""}`}
                  >
                    <Monitor size={14} className="text-gray-500" />
                  </button>
                  <button
                    onClick={() => setPreviewDevice("mobile")}
                    className={`p-1 cursor-pointer ${previewDevice === "mobile" ? "bg-gray-200" : ""}`}
                  >
                    <Smartphone size={14} className="text-gray-500" />
                  </button>
                </div>
              </div>
            </div>
            <div className={`p-4 bg-white ${previewDevice === "mobile" ? "max-w-[390px] mx-auto" : ""}`}>
              <div className="bg-gray-100 rounded-lg h-32 flex items-center justify-center text-gray-300 mb-3 overflow-hidden">
                {cover ? (
                  <img src={cover} alt="cover" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={32} />
                )}
              </div>
              <p className={`text-[#111827] mb-1 ${previewMode === "senior" ? "text-lg" : "text-base"}`} style={{ fontWeight: 700 }}>
                {form.title || "(제목 미리보기)"}
              </p>
              <p className={`text-gray-500 ${previewMode === "senior" ? "text-base" : "text-sm"}`}>
                {previewMode === "senior"
                  ? (form.summary_senior || "(어르신 요약 미리보기)")
                  : (form.summary_normal || "(일반 요약 미리보기)")}
              </p>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm">{previewMode === "senior" ? form.content_senior || form.content_normal : form.content_normal}</p>
            </div>
          </div>
        </div>
      </AdminModal>
      <PostDeleteDialog editor={editor} />
    </div>
  );
}
