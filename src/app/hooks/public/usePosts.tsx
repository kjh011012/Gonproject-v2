import { useEffect, useState } from "react";
import { ApiError } from "../../lib/api/client";
import type { ApiResponse } from "../../lib/api/client";
import { postApi } from "../../lib/api/posts";
import type { Board, Post } from "../../lib/api/posts";

interface QueryState<T> {
  data?: T;
  meta?: ApiResponse<T>["meta"];
  error?: string;
  missing?: boolean;
  loading: boolean;
}

function usePostQuery<T>(key: string, load: () => Promise<ApiResponse<T>>) {
  const [result, setResult] = useState<{ key: string; state: QueryState<T> }>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(({ data, meta }) => {
      if (active) setResult({ key, state: { data, meta, loading: false } });
    }).catch((error: unknown) => {
      if (active) setResult({ key, state: {
        loading: false,
        missing: error instanceof ApiError && error.status === 404,
        error: error instanceof Error ? error.message : "게시물을 불러올 수 없습니다.",
      } });
    });
    return () => { active = false; };
    // The key contains every request parameter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, revision]);

  return {
    ...(result?.key === key ? result.state : { loading: true }),
    retry: () => {
      setResult(undefined);
      setRevision((previous) => previous + 1);
    },
  };
}

export function usePublicPosts(board: Board, params: Parameters<typeof postApi.publicList>[1] = {}) {
  const query = usePostQuery<Post[]>(JSON.stringify([board, params]), () => postApi.publicList(board, params));
  return { ...query, items: query.data ?? [] };
}

export function usePublicPost(board: Board, id: number) {
  return usePostQuery<Post>(`${board}/${id}`, () => postApi.publicDetail(board, id));
}

const VIEW_WINDOW = 30 * 60 * 1000;
const recentViews = new Map<string, number>();

export function usePostView(board: Board, post: Post | undefined) {
  const id = post?.id;
  const [view, setView] = useState<{ id: number; count: number }>();
  useEffect(() => {
    if (id === undefined) return;
    const postId = id;
    let active = true;
    let checked = false;
    const key = `gondolbom:view:${board}:${postId}`;
    async function record() {
      if (!active || checked || document.visibilityState !== "visible") return;
      checked = true;
      const now = Date.now();
      const expires = now + VIEW_WINDOW;
      let seen = recentViews.get(key) ?? 0;
      try { seen = Math.max(seen, Number(localStorage.getItem(key)) || 0); } catch { /* Storage can be disabled. */ }
      if (seen > now) return;
      for (const [storedKey, until] of recentViews) {
        if (until <= now) recentViews.delete(storedKey);
      }
      recentViews.set(key, expires);
      try {
        // Retain only unexpired timestamps for this site's own view policy.
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const storedKey = localStorage.key(i);
          if (storedKey?.startsWith("gondolbom:view:") && Number(localStorage.getItem(storedKey)) <= now) {
            localStorage.removeItem(storedKey);
          }
        }
        localStorage.setItem(key, String(expires));
      } catch { /* Keep the in-memory guard. */ }
      try {
        const { data } = await postApi.view(board, postId);
        if (active) setView({ id: postId, count: data.viewCount });
      } catch (error) {
        // Only retry a definitively rejected request. A lost response may follow a committed view.
        if (error instanceof ApiError && [400, 403, 404, 429].includes(error.status)) {
          recentViews.delete(key);
          try { localStorage.removeItem(key); } catch { /* No persistent guard to clear. */ }
        }
      }
    }
    function onVisible() {
      if (document.visibilityState !== "visible") return;
      if (navigator.locks) {
        void navigator.locks.request(key, record).catch(() => void record());
      } else {
        void record();
      }
    }
    // StrictMode can discard the first mount before the request leaves the browser.
    const timer = window.setTimeout(onVisible, 0);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [board, id]);
  return view?.id === id ? view?.count ?? post?.viewCount : post?.viewCount;
}

export function PublicPostFeedback({ query, emptyMessage = "표시할 게시물이 없습니다." }: {
  query: ReturnType<typeof usePublicPosts>;
  emptyMessage?: string;
}) {
  if (query.error) return <p role="alert" className="text-sm text-[#7A8584] py-4">
    {query.error} <button onClick={query.retry} className="underline">다시 시도</button>
  </p>;
  if (query.loading) return <p role="status" className="text-sm text-[#7A8584] py-4">게시물을 불러오는 중…</p>;
  return query.items.length ? null : <p className="text-sm text-[#7A8584] py-4">{emptyMessage}</p>;
}

export function PublicPostPagination({ page, pages, onChange }: {
  page: number; pages?: number; onChange: (page: number) => void;
}) {
  if (!pages || pages < 2) return null;
  return <nav aria-label="게시물 페이지" className="mt-8 flex justify-center items-center gap-4 text-sm text-[#1F4B43]">
    <button className="underline disabled:opacity-40" disabled={page === 1} onClick={() => onChange(page - 1)}>이전</button>
    <span>{page} / {pages}</span>
    <button className="underline disabled:opacity-40" disabled={page >= pages} onClick={() => onChange(page + 1)}>다음</button>
  </nav>;
}
