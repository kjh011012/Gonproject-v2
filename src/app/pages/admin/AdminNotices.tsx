import { useState } from "react";
import { PostViews } from "../../components/PostViews";
import { Plus, Search, Edit2, Eye, Pin } from "lucide-react";
import { StatusBadge, Badge } from "../../components/admin/AdminBadge";
import { useAdminAction } from "../../components/layouts/AdminLayout";
import { ListFeedback, PostDeleteDialog, PostPagination, PostEditingModal, usePostEditor } from "../../components/admin/PostEditor";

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
  const canCreate = useAdminAction("/admin/notices", "create");
  const canEdit = useAdminAction("/admin/notices", "update");
  const canDelete = useAdminAction("/admin/notices", "delete");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const editor = usePostEditor("notices", search, statusFilter);
  const { items, selected } = editor;
  const [previewOnly, setPreviewOnly] = useState(false);
  const editorOpen = editor.editing || Boolean(selected);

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
        {canCreate && <button
          onClick={() => { setPreviewOnly(false); editor.startNew(); }}
          className="px-4 py-2 rounded-lg bg-[#1F6B78] text-white text-sm flex items-center gap-1.5 cursor-pointer"
          style={{ fontWeight: 600 }}
        >
          <Plus size={16} /> 공지 작성
        </button>}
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
                    {canEdit && <button
                      onClick={() => { setPreviewOnly(false); void editor.open(n.id, true); }}
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"
                      title="편집"
                    >
                      <Edit2 size={14} />
                    </button>}
                    <button
                      onClick={() => {
                        setPreviewOnly(true);
                        void editor.open(n.id);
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

      <PostEditingModal
        board="notices"
        editor={editor}
        open={editorOpen}
        previewOnly={previewOnly}
        title={previewOnly ? "공지 상세" : selected ? "공지 수정" : "공지 작성"}
        onEdit={canEdit ? () => setPreviewOnly(false) : undefined}
      />
      {canDelete && <PostDeleteDialog editor={editor} />}
    </div>
  );
}
