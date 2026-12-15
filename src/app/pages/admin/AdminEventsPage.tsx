import { useState } from "react";
import { PostViews } from "../../components/PostViews";
import { Plus, Eye, Edit, Copy, Search, Calendar, List, MapPin, Clock } from "lucide-react";
import { Badge } from "../../components/admin/AdminBadge";
import { AdminDetailPanel, DetailField } from "../../components/admin/AdminDetailPanel";
import { useAdminAction, useLargeMode } from "../../components/layouts/AdminLayout";
import { ListFeedback, PostEditingModal, PostDeleteDialog, PostPagination } from "../../components/admin/PostEditor";
import { usePostEditor } from "../../components/admin/PostEditor";
import { mediaUrl, POST_STATUS_LABELS, postImage } from "../../lib/api/posts";

const recruitBadge = (s: string) => s === "모집중" ? "primary" as const : s === "마감" ? "neutral" as const : "accent" as const;
const publishBadge = (s: string) => s === "게시" ? "secondary" as const : s === "예약" ? "accent" as const : "neutral" as const;

export function AdminEventsPage() {
  const { isLarge } = useLargeMode();
  const canCreate = useAdminAction("/admin/events", "create");
  const canEdit = useAdminAction("/admin/events", "update");
  const canDelete = useAdminAction("/admin/events", "delete");
  const canDownload = useAdminAction("/admin/events", "download");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState("");
  const [previewId, setPreviewId] = useState<number | null>(null);

  const [month, setMonth] = useState(() => new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit",
  }).format(new Date()));
  const editor = usePostEditor("events", search, undefined, viewMode === "calendar" ? month : undefined);
  const { selected, editing, items } = editor;
  const filtered = editor.loading ? [] : items;
  const previewOnly = !editing && !!selected && selected.id === previewId;
  const [year, monthNumber] = month.split("-").map(Number);
  const dayOffset = new Date(year, monthNumber - 1, 1).getDay();
  const days = new Date(year, monthNumber, 0).getDate();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className={`${isLarge ? "text-xl" : "text-lg"} text-[#111827]`} style={{ fontWeight: 700 }}>우리의 활동 관리</h1>
          <p className="text-xs text-gray-400 mt-0.5">활동 게시물과 일정·모집 상태를 관리합니다</p>
        </div>
        <div className="flex items-center gap-2">
          {canCreate && <button onClick={() => editor.startNew()} className="px-3.5 py-2 rounded-lg bg-[#1F6B78] text-white text-xs cursor-pointer hover:bg-[#185A65] flex items-center gap-1.5" style={{ fontWeight: 600 }}><Plus size={14} />활동 작성</button>}
          <button disabled={!selected && !filtered.length} onClick={() => {
            const post = selected ?? filtered[0];
            if (!post) return;
            setPreviewId(post.id);
            void editor.open(post.id);
          }} className="px-3.5 py-2 rounded-lg border border-gray-200 text-xs text-[#374151] cursor-pointer hover:bg-gray-50 flex items-center gap-1.5" style={{ fontWeight: 500 }}><Eye size={14} />미리보기</button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <button onClick={() => { setViewMode("list"); editor.setPage(1); }} className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer flex items-center gap-1 ${viewMode === "list" ? "bg-[#1F6B78] text-white" : "bg-white text-gray-500 border border-gray-200"}`} style={{ fontWeight: viewMode === "list" ? 600 : 400 }}><List size={13} />리스트</button>
          <button onClick={() => { setViewMode("calendar"); editor.setPage(1); }} className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer flex items-center gap-1 ${viewMode === "calendar" ? "bg-[#1F6B78] text-white" : "bg-white text-gray-500 border border-gray-200"}`} style={{ fontWeight: viewMode === "calendar" ? 600 : 400 }}><Calendar size={13} />캘린더</button>
        </div>
        <div className="relative max-w-xs w-full">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); editor.setPage(1); }} aria-label="활동 검색" placeholder="활동명, 장소 검색..." className="w-full pl-9 pr-4 py-2 rounded-lg bg-white border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F6B78]/20" />
        </div>
      </div>

      <ListFeedback loading={editor.loading} error={editor.error} empty={!items.length} retry={editor.reload} />
      <div className="flex flex-col xl:flex-row gap-4">
        <div className="flex-1 min-w-0">
          {viewMode === "list" ? (
            <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F9FC]">
                  <tr>{["제목", "일정", "장소", "모집 상태", "게시 상태", "고정", "수정일", "조회", ""].map((h) => <th key={h} className="text-left px-4 py-3 text-xs text-[#9CA3AF]" style={{ fontWeight: 600 }}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id} onClick={() => { setPreviewId(null); void editor.open(e.id); }} className={`border-t border-gray-50 cursor-pointer ${selected?.id === e.id ? "bg-[#1F6B78]/5" : "hover:bg-[#F8F9FC]/50"}`}>
                      <td className="px-4 py-3">
                        <button onClick={(event) => { event.stopPropagation(); setPreviewId(null); void editor.open(e.id); }} className="text-left text-[#111827]" style={{ fontWeight: 600 }}>{e.title}</button>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{e.eventDate}<br />{e.eventTime}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{e.location}</td>
                      <td className="px-4 py-3"><Badge variant={recruitBadge(e.recruitStatus)}>{e.recruitStatus}</Badge></td>
                      <td className="px-4 py-3"><Badge variant={publishBadge(POST_STATUS_LABELS[e.status])}>{POST_STATUS_LABELS[e.status]}</Badge></td>
                      <td className="px-4 py-3 text-center">{e.isPinned ? <span className="text-[#1F6B78]">📌</span> : <span className="text-gray-300">-</span>}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">{e.updatedAt.slice(0, 10)}</td>
                      <td className="px-4 py-3 text-xs text-gray-500"><PostViews count={e.viewCount} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1" onClick={(ev) => ev.stopPropagation()}>
                          {canEdit && <button aria-label="활동 편집" onClick={() => void editor.open(e.id, true)} className="p-1 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"><Edit size={13} /></button>}
                          {canCreate && <button aria-label="활동 복제" onClick={() => void editor.open(e.id, true, true)} className="p-1 rounded hover:bg-gray-100 text-gray-400 cursor-pointer"><Copy size={13} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-6 text-center text-gray-400">
              <Calendar size={32} className="mx-auto mb-3 opacity-30" />
              <input type="month" aria-label="행사 달력 월" value={month} min="2000-01" max="2099-12"
                onChange={(event) => { if (event.target.validity.valid && event.target.value) { setMonth(event.target.value); editor.setPage(1); } }}
                className="text-sm px-2 py-1 border rounded" />
              <div className="mt-4 grid grid-cols-7 gap-1 text-xs max-w-lg mx-auto">
                {["일","월","화","수","목","금","토"].map((d) => <div key={d} className="py-1 text-gray-400" style={{ fontWeight: 600 }}>{d}</div>)}
                {Array.from({ length: dayOffset + days }, (_, index) => {
                  const day = index - dayOffset + 1;
                  if (day < 1) return <div key={index} />;
                  const date = `${month}-${String(day).padStart(2, "0")}`;
                  const events = filtered.filter((event) => event.eventDate === date);
                  return <div key={index} className={`py-2 rounded min-w-0 ${events.length ? "bg-[#1F6B78]/10 text-[#1F6B78]" : "text-gray-600"}`}>
                    <span>{day}</span>
                    {events.map((event) => <button key={event.id} title={event.title} onClick={() => { setPreviewId(null); void editor.open(event.id); }}
                      className="block w-full px-1 truncate text-[#1F6B78] underline">{event.title}</button>)}
                  </div>;
                })}
              </div>
            </div>
          )}
          <PostPagination page={editor.page} pages={editor.pages} total={editor.total} onChange={editor.setPage} />
        </div>

        {selected && !editing && !previewOnly && (
          <AdminDetailPanel keyboardDialog title={selected.title}
            onClose={editor.close} width="w-full xl:w-[420px]">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Badge variant={recruitBadge(selected.recruitStatus)}>{selected.recruitStatus}</Badge>
                  <Badge variant={publishBadge(POST_STATUS_LABELS[selected.status])}>{POST_STATUS_LABELS[selected.status]}</Badge>
                  <Badge variant="neutral">{selected.category}</Badge>
                </div>
                <DetailField label="일정"><p className="text-sm flex items-center gap-1"><Clock size={13} />{selected.eventDate} {selected.eventTime}</p></DetailField>
                <DetailField label="장소"><p className="text-sm flex items-center gap-1"><MapPin size={13} />{selected.location}</p></DetailField>
                <DetailField label="본문"><p className="text-sm whitespace-pre-wrap break-words">{selected.contentNormal}</p></DetailField>
                {postImage(selected, true) && <img src={postImage(selected, true)} alt={selected.title} className="w-full rounded-lg" />}
                {canDownload && selected.attachmentUpload && <a className="block text-sm underline" href={mediaUrl(selected.attachmentUpload, true)}>첨부파일 다운로드</a>}
                <DetailField label="수정일"><p className="text-xs text-gray-500">{selected.updatedAt.slice(0, 10)}</p></DetailField>
                <div className="flex gap-2">
                  {canEdit && <button onClick={() => void editor.open(selected.id, true)} className="flex-1 py-2 rounded-lg border border-gray-200 text-xs text-[#374151]">편집</button>}
                  {canDelete && <button onClick={() => editor.setConfirmDelete(true)} className="px-3 py-2 text-xs text-red-700">삭제</button>}
                </div>
              </div>
          </AdminDetailPanel>
        )}
      </div>

      <PostEditingModal
        board="events" editor={editor} open={editing || previewOnly} previewOnly={previewOnly}
        title={previewOnly ? "활동 미리보기" : selected ? `${selected.title} 편집` : "활동 작성"}
        onEdit={selected ? () => void editor.open(selected.id, true) : undefined}
      />
      <PostDeleteDialog editor={editor} />
    </div>
  );
}
