import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError } from "../../lib/api/client";
import { postApi } from "../../lib/api/posts";
import type { AdminPost, Board, Post, PostForm } from "../../lib/api/posts";
import { PublishedPostArticle } from "../../pages/CommunityDetail";
import { PublicLayout } from "../layouts/PublicLayout";
import { SeniorModeProvider } from "../SeniorModeContext";

const PREVIEW_READY = "gondolbom:notice-preview-ready";
const PREVIEW_DATA = "gondolbom:notice-preview-data";

interface PreviewSnapshot {
  type: typeof PREVIEW_DATA;
  post: Post;
}

const detailTypes = { notices: "notices", events: "health", "media-docs": "press", "coop-stories": "coop" } as const;

const migratedNoticeIds = [11, 12];
// Stable media keys of the original meeting notices preserve poster formatting
// even when a migrated notice is hidden and has no public API response.
const migratedNoticeMedia = new Map([
  ["dcd4253851ffa5ae425f6c42ed3191e6", 11],
  ["21e898bbda7e37cd1c80a60089e98324", 12],
  ["b3599100de7d248a7927d0287c8b7351", 12],
  ["fdb49f1a0732019844d2257663568114", 12],
]);

function noticePreviewId(post: AdminPost | null) {
  if (!post) return 0;
  for (const id of [post.coverUpload, post.extraImage, post.attachmentUpload]) {
    const migratedId = id ? migratedNoticeMedia.get(id) : undefined;
    if (migratedId) return migratedId;
  }
  return post.id;
}

async function loadPublicPost(post: AdminPost): Promise<Post | null> {
  if (!post.publishedAt || !["published", "scheduled"].includes(post.status)) return null;

  try {
    return (await postApi.publicDetail(post.board, post.id)).data;
  } catch (error) {
    if (post.board !== "notices" || !(error instanceof ApiError) || error.status !== 404) return null;
  }

  // The public API preserves the original URLs of the two migrated notices.
  const results = await Promise.allSettled(migratedNoticeIds.map((id) => postApi.publicDetail("notices", id)));
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const { data } = result.value;
    if (data.createdAt === post.createdAt && data.title === post.title &&
        data.coverUpload === post.coverUpload && data.contentNormal === post.contentNormal) return data;
  }
  return null;
}

function youtubeId(value: string) {
  const text = value.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password) return "";
    const parts = url.pathname.split("/").filter(Boolean);
    const isYoutube = ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname);
    const id = url.hostname === "youtu.be" && parts.length === 1 ? parts[0]
      : isYoutube && url.pathname === "/watch" ? url.searchParams.get("v")
      : isYoutube && ["shorts", "embed"].includes(parts[0]) && parts.length === 2 ? parts[1]
      : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

export function PostPreview({ board, form, post, device }: {
  board: Board;
  form: PostForm;
  post: AdminPost | null;
  device: "desktop" | "mobile";
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [publicNotice, setPublicNotice] = useState<{ adminId: number; post: Post } | null>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [draftDate] = useState(() => new Date().toISOString());
  const width = device === "mobile" ? 390 : 1280;
  const height = device === "mobile" ? 740 : 850;
  const scale = Math.min(1, availableWidth / width);
  const published = publicNotice && publicNotice.adminId === post?.id ? publicNotice.post : null;

  useEffect(() => {
    if (!post) return;
    let current = true;
    void loadPublicPost(post).then((notice) => {
      if (current) setPublicNotice(notice ? { adminId: post.id, post: notice } : null);
    });
    return () => { current = false; };
  }, [post]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    setAvailableWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const snapshot = useMemo<PreviewSnapshot>(() => ({
    type: PREVIEW_DATA,
    post: {
      id: published?.id ?? (board === "notices" ? noticePreviewId(post) : post?.id ?? 0),
      board,
      prev: published?.prev,
      next: published?.next,
      title: form.title.trim() || "(제목 미리보기)",
      summaryNormal: "",
      summarySenior: "",
      contentNormal: form.content_normal,
      kind: form.kind,
      category: form.category,
      isPinned: form.is_pinned,
      coverUrl: form.cover_url,
      coverUpload: form.cover_images[0] ?? null,
      coverImages: form.cover_images,
      attachmentUpload: form.attachment_upload,
      extraImage: form.body_images[0] ?? null,
      bodyImages: form.body_images,
      videoId: youtubeId(form.video_id),
      source: form.source,
      externalUrl: form.external_url,
      reportDate: form.report_date,
      eventDate: form.event_date,
      eventTime: form.event_time,
      location: form.location,
      recruitStatus: form.recruit_status,
      createdAt: post?.createdAt ?? draftDate,
      publishedAt: post?.publishedAt ?? null,
      viewCount: published?.viewCount ?? post?.viewCount ?? 0,
    },
  }), [board, form, post, published, draftDate]);

  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage(snapshot, window.location.origin);
    const receive = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow &&
          event.data?.type === PREVIEW_READY) send();
    };
    window.addEventListener("message", receive);
    send();
    return () => window.removeEventListener("message", receive);
  }, [snapshot]);

  return <div ref={container} className="bg-[#FAF9F6]">
    <div className="relative mx-auto overflow-hidden" style={{ width: width * scale, height: height * scale }}>
      <iframe
        ref={frame}
        src="#/notice-preview"
        sandbox="allow-scripts allow-same-origin"
        title={board === "notices" ? "고객 화면 공지사항 미리보기" : "고객 화면 게시물 미리보기"}
        className="absolute left-0 top-0 block origin-top-left max-w-none border-0"
        style={{ width, height, transform: `scale(${scale})` }}
      />
    </div>
  </div>;
}

export function NoticePreviewFrame() {
  const [snapshot, setSnapshot] = useState<PreviewSnapshot | null>(null);

  useEffect(() => {
    if (window.parent === window) return;
    const receive = (event: MessageEvent<PreviewSnapshot>) => {
      if (event.origin === window.location.origin && event.source === window.parent &&
          event.data?.type === PREVIEW_DATA) setSnapshot(event.data);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  if (!snapshot) return null;

  return <SeniorModeProvider previewMode={false}>
    <PublicLayout previewContent={
      <PublishedPostArticle post={snapshot.post} type={detailTypes[snapshot.post.board]} adminMedia />
    } />
  </SeniorModeProvider>;
}
