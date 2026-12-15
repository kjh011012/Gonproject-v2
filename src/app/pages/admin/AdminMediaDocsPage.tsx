import { useState } from "react";
import { PostViews } from "../../components/PostViews";
import { Plus, Search, Edit, ExternalLink, FileText } from "lucide-react";
import { Badge } from "../../components/admin/AdminBadge";
import { AdminDetailPanel, DetailField } from "../../components/admin/AdminDetailPanel";
import { useAdminAction, useLargeMode } from "../../components/layouts/AdminLayout";
import { ListFeedback, PostEditingModal, PostDeleteDialog, PostPagination, usePostEditor } from "../../components/admin/PostEditor";
import { mediaUrl, POST_STATUS_LABELS, postImage } from "../../lib/api/posts";

const typeBadge = (t: string) => t === "언론보도" ? "primary" as const : t === "운영 보고" ? "secondary" as const : "accent" as const;

export function AdminMediaDocsPage() {
  return <AdminPublishingBoard board="media-docs" />;
}

export function AdminCoopStoriesPage() {
  return <AdminPublishingBoard board="coop-stories" />;
}

function AdminPublishingBoard({ board }: { board: "media-docs" | "coop-stories" }) {
  const { isLarge } = useLargeMode();
  const canCreate = useAdminAction(`/admin/${board}`, "create");
  const canEdit = useAdminAction(`/admin/${board}`, "update");
  const canDelete = useAdminAction(`/admin/${board}`, "delete");
  const canDownload = useAdminAction(`/admin/${board}`, "download");
  const [search, setSearch] = useState("");

  const editor = usePostEditor(board, search);
  const isStory = board === "coop-stories";
  const bylineLabel = isStory ? "작성자" : "출처";
  const newLabel = isStory ? "이야기 작성" : "언론보도 작성";
  const { selected, editing } = editor;
  const filtered = editor.loading ? [] : editor.items;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className={`${isLarge ? "text-xl" : "text-lg"} text-[#111827]`} style={{ fontWeight: 700 }}>{isStory ? "우리 조합 이야기 관리" : "언론보도 관리"}</h1>
          <p className="text-xs text-gray-400 mt-0.5">{isStory ? "게시한 글은 커뮤니티의 우리 조합 이야기에 표시됩니다" : "언론 기사와 보도자료를 관리합니다"}</p>
        </div>
        {canCreate && <button onClick={() => editor.startNew()} className="px-3.5 py-2 rounded-lg bg-[#1F6B78] text-white text-xs cursor-pointer hover:bg-[#185A65] flex items-center gap-1.5" style={{ fontWeight: 600 }}><Plus size={14} />{newLabel}</button>}
      </div>

      <div className="bg-white rounded-xl p-3 shadow-sm flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); editor.setPage(1); }} aria-label={isStory ? "이야기 검색" : "언론보도 검색"} placeholder={`제목, ${bylineLabel} 검색...`} className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#F8F9FC] border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F6B78]/20" />
        </div>
        <span className="text-xs text-gray-400 ml-auto">{editor.total}건</span>
      </div>

      <ListFeedback loading={editor.loading} error={editor.error} empty={!editor.items.length} retry={editor.reload} />
      <div className="flex flex-col xl:flex-row gap-4">
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F9FC]"><tr>{["유형", "제목", bylineLabel, isStory ? "등록일" : "발행일", "링크/파일", "게시 상태", "조회", ""].map((h) => <th key={h} className="text-left px-4 py-3 text-xs text-[#9CA3AF]" style={{ fontWeight: 600 }}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id} onClick={() => void editor.open(d.id)} className={`border-t border-gray-50 cursor-pointer ${selected?.id === d.id ? "bg-[#1F6B78]/5" : "hover:bg-[#F8F9FC]/50"}`}>
                    <td className="px-4 py-3"><Badge variant={typeBadge(d.category)}>{d.category}</Badge></td>
                    <td className="px-4 py-3 text-[#111827]" style={{ fontWeight: 600 }}><button onClick={(event) => { event.stopPropagation(); void editor.open(d.id); }} className="text-left">{d.title}</button></td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{d.source}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{isStory ? d.createdAt.slice(0, 10) : d.reportDate}</td>
                    <td className="px-4 py-3 flex gap-1">
                      {d.externalUrl && <span className="text-[#1F6B78]"><ExternalLink size={13} /></span>}
                      {d.attachmentUpload && <span className="text-gray-500"><FileText size={13} /></span>}
                    </td>
                    <td className="px-4 py-3"><Badge variant={d.status === "published" ? "secondary" : "neutral"}>{POST_STATUS_LABELS[d.status]}</Badge></td>
                    <td className="px-4 py-3 text-xs text-gray-500"><PostViews count={d.viewCount} /></td>
                    <td className="px-4 py-3">{canEdit && <button aria-label={isStory ? "이야기 편집" : "언론보도 편집"} onClick={(e) => { e.stopPropagation(); void editor.open(d.id, true); }} className="p-1 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"><Edit size={13} /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PostPagination page={editor.page} pages={editor.pages} total={editor.total} onChange={editor.setPage} />
        </div>

        {selected && !editing && (
          <AdminDetailPanel keyboardDialog title={selected.title}
            onClose={editor.close} width="w-full xl:w-[400px]">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Badge variant={typeBadge(selected.category)}>{selected.category}</Badge>
                  <Badge variant={selected.status === "published" ? "secondary" : "neutral"}>{POST_STATUS_LABELS[selected.status]}</Badge>
                </div>
                <DetailField label={bylineLabel}><p className="text-sm">{selected.source}</p></DetailField>
                {!isStory && <DetailField label="발행일"><p className="text-sm">{selected.reportDate}</p></DetailField>}
                <DetailField label="본문"><p className="text-sm whitespace-pre-wrap break-words">{selected.contentNormal}</p></DetailField>
                {postImage(selected, true) && <img src={postImage(selected, true)} alt={selected.title} className="w-full rounded-lg" />}
                {selected.externalUrl && <a className="block text-sm underline" href={selected.externalUrl} target="_blank" rel="noreferrer">원문 보기</a>}
                {canDownload && selected.attachmentUpload && <a className="block text-sm underline" href={mediaUrl(selected.attachmentUpload, true)}>첨부파일 다운로드</a>}
                <div className="flex gap-2">
                  {canEdit && <button onClick={() => void editor.open(selected.id, true)} className="flex-1 py-2 rounded-lg border border-gray-200 text-xs text-[#374151]">편집</button>}
                  {canDelete && <button onClick={() => editor.setConfirmDelete(true)} className="px-3 py-2 text-xs text-red-700">삭제</button>}
                </div>
              </div>
          </AdminDetailPanel>
        )}
      </div>
      <PostEditingModal board={board} editor={editor} open={editing} title={selected ? `${selected.title} 편집` : newLabel} />
      <PostDeleteDialog editor={editor} />
    </div>
  );
}
