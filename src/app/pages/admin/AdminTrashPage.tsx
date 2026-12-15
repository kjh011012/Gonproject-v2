import { useAdminAction } from "../../components/layouts/AdminLayout";
import { useCallback, useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ApiError, PHASE1_API_BASE_URL, requestJson } from "../../lib/api/client";

type Post = { id: number; board: string; title: string; deleted_at: string };
type FileEntry = { id: number; media_type: string; trashed_at: string };
const publicPath = "/admin/content-trash";
const securePath = "/admin/security/file-trash";
const boards: Record<string, string> = {
  notices: "공지사항", events: "우리의 활동", "media-docs": "언론보도", "coop-stories": "지금 우리조합",
};
const button = "inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-45";

function unavailable(error: unknown) {
  if (error instanceof ApiError && error.status === 404) return "이 환경에서 복구가 활성화되지 않았습니다.";
  return error instanceof Error ? error.message : "휴지통을 불러올 수 없습니다.";
}

export function AdminTrashPage() {
  const canRestore = useAdminAction("/admin/trash", "approve");
  const [posts, setPosts] = useState<Post[]>();
  const [files, setFiles] = useState<FileEntry[]>();
  const [postError, setPostError] = useState("");
  const [fileError, setFileError] = useState("");
  const [pending, setPending] = useState("");
  const [updated, setUpdated] = useState("");
  const loadPosts = useCallback(async () => {
    const reply = await requestJson<Post[]>(publicPath, {}, PHASE1_API_BASE_URL);
    setPosts(reply.data);
  }, []);
  const loadFiles = useCallback(async () => {
    const reply = await requestJson<FileEntry[]>(securePath, {}, PHASE1_API_BASE_URL);
    setFiles(reply.data);
  }, []);

  useEffect(() => {
    void loadPosts().catch((error: unknown) => setPostError(unavailable(error)));
    void loadFiles().catch((error: unknown) => setFileError(unavailable(error)));
  }, [loadPosts, loadFiles]);

  async function restore(path: string, reload: () => Promise<void>, setError: (message: string) => void, success: string) {
    if (pending) return;
    setPending(path);
    setError("");
    setUpdated("");
    try {
      await requestJson(path, { method: "POST" }, PHASE1_API_BASE_URL);
      setUpdated(success);
      await reload();
    } catch (error) {
      setError(unavailable(error));
    } finally {
      setPending("");
    }
  }

  return <section className="space-y-5">
    <h1 className="text-xl font-bold">휴지통 및 복구</h1>
    {updated && <p role="status" className="text-sm text-slate-700">{updated}</p>}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <h2 className="p-4 font-semibold">공개 콘텐츠</h2>
      {postError && <p className="px-4 pb-3 text-sm" role="alert">{postError}</p>}
      {!posts?.length && !postError && <p className="px-4 pb-4 text-sm text-slate-600">{posts ? "복구할 게시물이 없습니다." : "불러오는 중…"}</p>}
      <ul className="divide-y border-slate-100">{posts?.map((post) => <li key={post.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div><p className="text-sm font-semibold">{post.title}</p><p className="text-xs text-slate-600">{boards[post.board] ?? post.board} · {post.deleted_at.slice(0, 10)}</p></div>
        {canRestore && <button className={button} disabled={Boolean(pending)} onClick={() => void restore(
          `${publicPath}/${post.board}/${post.id}/restore`, loadPosts, setPostError, "게시물을 초안으로 복구했습니다.",
        )}><RotateCcw size={14} />초안으로 복구</button>}
      </li>)}</ul>
    </section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <h2 className="p-4 font-semibold">보호 첨부</h2>
      {fileError && <p className="px-4 pb-3 text-sm" role="alert">{fileError}</p>}
      {!files?.length && !fileError && <p className="px-4 pb-4 text-sm text-slate-600">{files ? "복구할 보호 첨부가 없습니다." : "불러오는 중…"}</p>}
      <ul className="divide-y border-slate-100">{files?.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div><p className="text-sm font-semibold">보호 첨부 #{file.id}</p><p className="text-xs text-slate-600">{file.media_type} · {file.trashed_at.slice(0, 10)}</p></div>
        {canRestore && <button className={button} disabled={Boolean(pending)} onClick={() => void restore(
          `${securePath}/${file.id}/restore`, loadFiles, setFileError, "보호 첨부를 복구했습니다. 다운로드는 새 승인이 필요합니다.",
        )}><RotateCcw size={14} />첨부 복구</button>}
      </li>)}</ul>
    </section>
  </section>;
}
