import { useParams, useNavigate, Link } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft, ChevronLeft, ChevronRight, Share2, Paperclip,
  Eye, Clock, MapPin, BookOpen,
} from "lucide-react";
import { PostViews } from "../components/PostViews";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { usePostView, usePublicPost } from "../hooks/public/usePosts";
import { mediaUrl, postDate, postImage } from "../lib/api/posts";
import type { Board, Post } from "../lib/api/posts";

/* ─── Types ─── */

/* ─── Helpers ─── */

function formatNoticeDate(d: string) {
  const [y, m, dd] = d.split("-");
  return `${y}년 ${parseInt(m)}월 ${parseInt(dd)}일`;
}

/* ═══════════════════════════════════════════════
   Shared Layout: 카테고리 → 제목 → 메타 → 이미지 → 본문
   참고 이미지 기반의 깔끔한 에디토리얼 레이아웃
   ═══════════════════════════════════════════════ */
function ArticleLayout({
  backTo,
  backLabel,
  badge,
  badgeClassName,
  title,
  metaItems,
  image,
  imageAlt,
  imageLink,
  precedingImage,
  additionalCovers,
  youtubeId,
  youtubeUrl,
  verticalVideo = false,
  containImage = false,
  attachment,
  children,
  footer,
}: {
  backTo: string;
  backLabel: string;
  badge: string;
  badgeClassName?: string;
  title: string;
  metaItems: { label?: string; views?: number }[];
  image: string;
  imageAlt: string;
  imageLink?: string;
  precedingImage?: { src: string; alt: string };
  additionalCovers?: string[];
  youtubeId?: string;
  youtubeUrl?: string;
  verticalVideo?: boolean;
  containImage?: boolean;
  attachment?: { url: string; label: string };
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const articleImage = image ? (
    <ImageWithFallback
      src={image}
      alt={imageAlt}
      className={containImage ? "h-auto w-full" : "w-full h-auto max-h-[480px] object-cover"}
    />
  ) : null;

  return (
    <div className="contents">
      {/* Minimal top bar */}
      <div className="bg-[#FAF9F6] border-b border-[#EAE1D3]">
        <div className="max-w-[820px] mx-auto px-5 sm:px-6 py-4">
          <button
            onClick={() => navigate(backTo)}
            className="flex items-center gap-1.5 text-[#7A8584] hover:text-[#1F4B43] transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span className="text-sm" style={{ fontWeight: 500 }}>{backLabel}</span>
          </button>
        </div>
      </div>

      {/* Article */}
      <article className="bg-[#FAF9F6] pb-16 md:pb-24">
        <div className="max-w-[820px] mx-auto px-5 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            {/* ── Header ── */}
            <div className="pt-8 md:pt-12 pb-6">
              {/* Badge */}
              <span
                className={`inline-block px-3.5 py-1.5 rounded-full text-[13px] mb-5 ${
                  badgeClassName || "bg-[#F0EDEA] text-[#4A5553]"
                }`}
                style={{ fontWeight: 500 }}
              >
                {badge}
              </span>

              {/* Title */}
              <h1
                className="text-[#1F2623] text-[22px] md:text-[28px] leading-snug mb-5"
                style={{ fontWeight: 800 }}
              >
                {title}
              </h1>

              {/* Meta line: date · author · share */}
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[13px] text-[#999]">
                {metaItems.map((m, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-[#D6CCBC] mx-0.5">·</span>}
                    {m.views === undefined ? m.label : <PostViews count={m.views} />}
                  </span>
                ))}
                <span className="text-[#D6CCBC] mx-0.5">·</span>
                <button
                  onClick={() => alert("공유 기능은 준비 중입니다.")}
                  className="flex items-center gap-1 text-[#999] hover:text-[#1F4B43] transition-colors cursor-pointer"
                >
                  <Share2 size={13} /> 공유
                </button>
                {attachment ? (
                  <a
                    href={attachment.url}
                    className="ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1F4B43] px-3 text-sm font-semibold text-white hover:bg-[#2F6C64]"
                  >
                    <Paperclip size={16} aria-hidden="true" /> {attachment.label}
                  </a>
                ) : null}
              </div>
            </div>

            {/* ── Media ── */}
            {precedingImage && (
              <ImageWithFallback
                src={precedingImage.src}
                alt={precedingImage.alt}
                className="mb-6 h-auto w-full rounded-xl"
              />
            )}
            {(youtubeId || image) && <div className="rounded-xl overflow-hidden mb-8 md:mb-10">
              {youtubeId ? (
                <div className="bg-black p-3 md:p-4">
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&rel=0&modestbranding=1&playsinline=1`}
                    title={imageAlt}
                    className={`${verticalVideo ? "mx-auto aspect-[9/16] max-h-[72dvh] w-full max-w-[360px]" : "aspect-video w-full"} border-0`}
                    allow="autoplay; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                  />
                  {youtubeUrl && (
                    <div className="bg-black px-2 pb-2 pt-4 text-center">
                      <a
                        href={youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm text-[#1F2623] transition-colors hover:bg-[#F7F2E8]"
                        style={{ fontWeight: 700 }}
                      >
                        YouTube에서 재생하기
                      </a>
                    </div>
                  )}
                </div>
              ) : imageLink ? (
                <a href={imageLink} target="_blank" rel="noreferrer" aria-label={`${imageAlt} 원본 보기 (새 탭)`} className="block">
                  {articleImage}
                </a>
              ) : articleImage}
            </div>}

            {additionalCovers?.map((src, index) => (
              <ImageWithFallback key={src} src={src} alt={`${title} 커버 이미지 ${index + 1}`} loading="lazy" className="mb-6 w-full rounded-xl" />
            ))}

            {/* ── Body ── */}
            <div className="text-[#4A5553] leading-[1.95] space-y-6 text-[15px] md:text-base">
              {children}
            </div>

            {/* ── Footer (prev/next etc.) ── */}
            {footer}
          </motion.div>
        </div>
      </article>
    </div>
  );
}

/* ─── Navigation between articles ─── */
function PrevNextNav({
  prev,
  next,
  basePath,
}: {
  prev: { id: number; title: string } | null;
  next: { id: number; title: string } | null;
  basePath: string;
}) {
  return (
    <div className="border-t border-[#EAE1D3] mt-12 pt-6 grid grid-cols-2 gap-4">
      {prev ? (
        <Link
          to={`${basePath}/${prev.id}`}
          className="group flex items-start gap-2 text-left"
        >
          <ChevronLeft size={16} className="text-[#7A8584] mt-0.5 shrink-0 group-hover:text-[#1F4B43] transition-colors" />
          <div>
            <span className="text-[11px] text-[#ABABAB] block mb-1">이전 글</span>
            <span className="text-sm text-[#4A5553] group-hover:text-[#1F4B43] transition-colors line-clamp-1" style={{ fontWeight: 500 }}>
              {prev.title}
            </span>
          </div>
        </Link>
      ) : <div />}
      {next ? (
        <Link
          to={`${basePath}/${next.id}`}
          className="group flex items-start gap-2 text-right justify-end"
        >
          <div>
            <span className="text-[11px] text-[#ABABAB] block mb-1">다음 글</span>
            <span className="text-sm text-[#4A5553] group-hover:text-[#1F4B43] transition-colors line-clamp-1" style={{ fontWeight: 500 }}>
              {next.title}
            </span>
          </div>
          <ChevronRight size={16} className="text-[#7A8584] mt-0.5 shrink-0 group-hover:text-[#1F4B43] transition-colors" />
        </Link>
      ) : <div />}
    </div>
  );
}

const PUBLIC_BOARD = {
  notices: { board: "notices", backTo: "/notices", label: "공지사항" },
  press: { board: "media-docs", backTo: "/community/press", label: "언론보도" },
  health: { board: "events", backTo: "/community", label: "우리의 활동" },
  coop: { board: "coop-stories", backTo: "/community/resources", label: "우리 조합 이야기" },
} satisfies Record<string, { board: Board; backTo: string; label: string }>;

function PublishedDetail({ id, type }: { id: number; type: keyof typeof PUBLIC_BOARD }) {
  const { board, backTo, label } = PUBLIC_BOARD[type];
  const query = usePublicPost(board, id);
  const post = query.data;
  const views = usePostView(board, post);

  if (query.missing) return <NotFoundMessage backTo={backTo} label={label} />;
  if (query.error) return <div className="p-8 text-center text-[#7A8584]" role="alert">
    {query.error} <button onClick={query.retry} className="underline">다시 시도</button>
  </div>;
  if (!post) return <p role="status" className="p-8 text-center text-[#7A8584]">게시물을 불러오는 중…</p>;

  return <PublishedPostArticle post={post} type={type} views={views} />;
}

export function PublishedPostArticle({ post, type, views, adminMedia = false }: {
  post: Post;
  type: keyof typeof PUBLIC_BOARD;
  views?: number;
  adminMedia?: boolean;
}) {
  const { board, backTo, label } = PUBLIC_BOARD[type];
  const media = postImage(post, adminMedia);
  const bodyImages = post.bodyImages ?? (post.extraImage ? [post.extraImage] : []);
  const extra = bodyImages[0] ? mediaUrl(bodyImages[0], adminMedia) : undefined;
  const posterNotice = board === "notices" && [11, 12].includes(post.id);
  const video = post.kind === "video" && post.videoId;
  const date = postDate(post);
  const body = post.contentNormal || post.summaryNormal;
  const additionalCovers = post.coverImages?.slice(video && !(posterNotice && extra) ? 0 : 1)
    .map((id) => mediaUrl(id, adminMedia));
  const mediaLabel = post.kind === "video" ? "영상" : "일반";
  return (
    <ArticleLayout
      backTo={backTo}
      backLabel={`${label} 목록`}
      badge={type === "health" ? label : post.source || mediaLabel}
      badgeClassName="bg-[#1F4B43]/8 text-[#1F4B43]"
      title={post.title}
      metaItems={[
        { label: type === "notices" && date ? formatNoticeDate(date) : date },
        ...(type === "coop" ? [{ label: post.authorName ?? (post.source.trim() || "관리자") }] : []),
        { views: views ?? post.viewCount },
        ...(post.reportDate ? [{ label: `보도일 ${post.reportDate}` }] : []),
        ...(post.eventDate ? [{ label: `행사일 ${post.eventDate}${post.eventTime ? ` ${post.eventTime}` : ""}` }] : []),
        ...(post.location ? [{ label: post.location }] : []),
        ...(post.eventDate && post.recruitStatus !== "안내만" ? [{ label: post.recruitStatus }] : []),
      ]}
      image={posterNotice && extra ? extra : media}
      imageAlt={posterNotice && extra ? "공고문" : post.title}
      imageLink={posterNotice ? extra : undefined}
      precedingImage={posterNotice && extra && media ? { src: media, alt: post.title } : undefined}
      additionalCovers={additionalCovers}
      containImage={posterNotice}
      youtubeId={video || undefined}
      youtubeUrl={video ? `https://www.youtube.com/watch?v=${post.videoId}` : undefined}
      verticalVideo={type === "health" && post.id === 7}
      attachment={post.attachmentUpload ? { url: mediaUrl(post.attachmentUpload, adminMedia), label: post.id === 12 && board === "notices" ? "위임장 내려받기" : "첨부파일 내려받기" } : undefined}
      footer={<PrevNextNav prev={post.prev ?? null} next={post.next ?? null} basePath={`/community/${type}`} />}
    >
      {body && <p className="whitespace-pre-wrap break-words">{body}</p>}
      {bodyImages.slice(posterNotice ? 1 : 0).map((id, index) => (
        <ImageWithFallback key={id} src={mediaUrl(id, adminMedia)} alt={`${post.title} 본문 이미지 ${index + 1}`} loading="lazy" className="rounded-xl w-full h-auto" />
      ))}
      {post.externalUrl && <p><a href={post.externalUrl} target="_blank" rel="noreferrer" className="underline text-[#1F4B43]">원문 보기</a></p>}
    </ArticleLayout>
  );
}

/* ─── 404 fallback ─── */
function NotFoundMessage({ backTo, label }: { backTo: string; label: string }) {
  const navigate = useNavigate();
  return (
    <div className="contents">
      <div className="bg-[#FAF9F6] min-h-[60vh] flex items-center justify-center">
        <div className="text-center px-5">
          <p className="text-[#7A8584] text-lg mb-6">
            요청하신 게시글을 찾을 수 없습니다.
          </p>
          <button
            onClick={() => navigate(backTo)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1F4B43] text-white text-sm cursor-pointer hover:bg-[#2A6359] transition-colors"
            style={{ fontWeight: 600 }}
          >
            <ArrowLeft size={14} /> {label} 목록으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MAIN EXPORT — Route component
   ═══════════════════════════════════════════════ */
export function CommunityDetailPage() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const numId = Number(id);

  if (!type || isNaN(numId)) {
    return <NotFoundMessage backTo="/community" label="커뮤니티" />;
  }

  switch (type) {
    case "notices":
    case "press":
    case "health":
    case "coop":
      return <PublishedDetail key={`${type}/${numId}`} id={numId} type={type} />;
    default:
      return <NotFoundMessage backTo="/community" label="커뮤니티" />;
  }
}
