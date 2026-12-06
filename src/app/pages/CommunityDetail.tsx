import { useParams, useNavigate, Link } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft, ChevronLeft, ChevronRight, Share2, Paperclip,
  Eye, Clock, MapPin, BookOpen,
} from "lucide-react";
import { PostViews } from "../components/PostViews";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { useSeniorMode } from "../components/SeniorModeContext";
import { usePostView, usePublicPost } from "../hooks/public/usePosts";
import { mediaUrl, postDate, postImage } from "../lib/api/posts";
import type { Board, Post } from "../lib/api/posts";
import { COOP_ARTICLES, DAILY_ENTRIES, MOOD_MAP } from "./Community";

/* ─── Types ─── */

/* ─── Helpers ─── */
const serif = { fontFamily: "'Noto Serif KR', serif" };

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
                style={{ ...serif, fontWeight: 800 }}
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

            {/* ── Body ── */}
            <div className="text-[#4A5553] leading-[1.95] space-y-6 text-[15px] md:text-base" style={serif}>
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
            <span className="text-sm text-[#4A5553] group-hover:text-[#1F4B43] transition-colors line-clamp-1" style={{ ...serif, fontWeight: 500 }}>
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
            <span className="text-sm text-[#4A5553] group-hover:text-[#1F4B43] transition-colors line-clamp-1" style={{ ...serif, fontWeight: 500 }}>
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
  health: { board: "events", backTo: "/community", label: "건강활동" },
} satisfies Record<string, { board: Board; backTo: string; label: string }>;

function PublishedDetail({ id, type }: { id: number; type: keyof typeof PUBLIC_BOARD }) {
  const { board, backTo, label } = PUBLIC_BOARD[type];
  const { isSenior } = useSeniorMode();
  const query = usePublicPost(board, id);
  const post = query.data;
  const views = usePostView(board, post);

  if (query.missing) return <NotFoundMessage backTo={backTo} label={label} />;
  if (query.error) return <div className="p-8 text-center text-[#7A8584]" role="alert">
    {query.error} <button onClick={query.retry} className="underline">다시 시도</button>
  </div>;
  if (!post) return <p role="status" className="p-8 text-center text-[#7A8584]">게시물을 불러오는 중…</p>;

  return <PublishedPostArticle post={post} type={type} isSenior={isSenior} views={views} />;
}

export function PublishedPostArticle({ post, type, isSenior, views, adminMedia = false }: {
  post: Post;
  type: keyof typeof PUBLIC_BOARD;
  isSenior: boolean;
  views?: number;
  adminMedia?: boolean;
}) {
  const { board, backTo, label } = PUBLIC_BOARD[type];
  const media = postImage(post, adminMedia);
  const extra = post.extraImage ? mediaUrl(post.extraImage, adminMedia) : undefined;
  const posterNotice = board === "notices" && [11, 12].includes(post.id);
  const video = post.kind === "video" && post.videoId;
  const date = postDate(post);
  const body = (isSenior && post.contentSenior) || post.contentNormal || post.summaryNormal;
  return (
    <ArticleLayout
      backTo={backTo}
      backLabel={`${label} 목록`}
      badge={post.source || post.category}
      badgeClassName={post.category === "긴급" ? "bg-[#C87C5A]/10 text-[#C87C5A]" : "bg-[#1F4B43]/8 text-[#1F4B43]"}
      title={post.title}
      metaItems={[
        { label: type === "notices" && date ? formatNoticeDate(date) : date },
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
      containImage={posterNotice}
      youtubeId={video || undefined}
      youtubeUrl={video ? `https://www.youtube.com/watch?v=${post.videoId}` : undefined}
      verticalVideo={type === "health" && post.id === 7}
      attachment={post.attachmentUpload ? { url: mediaUrl(post.attachmentUpload, adminMedia), label: post.id === 12 && board === "notices" ? "위임장 내려받기" : "첨부파일 내려받기" } : undefined}
      footer={<PrevNextNav prev={post.prev ?? null} next={post.next ?? null} basePath={`/community/${type}`} />}
    >
      <p className="whitespace-pre-wrap break-words">{body}</p>
      {!posterNotice && extra && <ImageWithFallback src={extra} alt={post.title} className="rounded-xl w-full h-auto" />}
      {post.externalUrl && <p><a href={post.externalUrl} target="_blank" rel="noreferrer" className="underline text-[#1F4B43]">원문 보기</a></p>}
    </ArticleLayout>
  );
}

/* ═══════════════════════════════════════════════
   DETAIL: 지금 우리조합은
   ═══════════════════════════════════════════════ */
function CoopDetail({ id }: { id: number }) {
  const item = COOP_ARTICLES.find((a) => a.id === id);
  if (!item) return <NotFoundMessage backTo="/community/resources" label="조합 소식" />;

  const idx = COOP_ARTICLES.findIndex((a) => a.id === id);
  const prev = idx > 0 ? COOP_ARTICLES[idx - 1] : null;
  const next = idx < COOP_ARTICLES.length - 1 ? COOP_ARTICLES[idx + 1] : null;

  const extraParagraphs =
    item.column === "이사장 칼럼"
      ? [
          "우리가 꿈꾸는 것은 거창한 것이 아닙니다. 아플 때 가까이에서 돌봐주는 의원, 평소에 건강을 함께 챙기는 이웃, 그리고 서로의 안부를 묻는 공동체. 그것이면 충분합니다.",
          "한 사람의 큰 기부보다 오백 명의 작은 출자가 더 큰 힘을 발휘합니다. 조합원 한 분 한 분이 곧 우리 마을 의료의 주인입니다.",
          "앞으로도 투명하게, 진심으로, 조합원 여러분과 함께 걸어가겠습니다. 감사합니다.",
        ]
      : item.column === "운영 보고"
        ? [
            "세부 운영 데이터와 재무 보고서는 사무국에서 열람하실 수 있으며, 조합원 총회에서 상세히 보고될 예정입니다.",
            "밝음의원 개원 준비는 시설 공사, 의료 인력 채용, 인허가 절차가 병행 진행 중이며, 상반기 개원이라는 목표에 차질 없이 추진되고 있습니다.",
            "조합원 여러분의 지속적인 관심과 참여가 우리 조합의 가장 큰 자산입니다. 궁금한 점은 언제든 사무국으로 연락 주시기 바랍니다.",
          ]
        : [
            "이러한 이야기들이 모여 우리 조합의 역사가 됩니다. 조합원 한 분 한 분의 경험과 목소리가 곧 (가칭)G온돌봄 의료복지사회적협동조합의 존재 이유입니다.",
            "여러분의 이야기를 들려주세요. 사무국으로 연락 주시면 인터뷰를 진행해 드립니다.",
          ];

  return (
    <ArticleLayout
      backTo="/community/resources"
      backLabel="조합 소식 목록"
      badge={item.column}
      badgeClassName="bg-[#F0EDEA] text-[#4A5553]"
      title={item.title}
      metaItems={[
        { label: item.date },
        { label: item.author },
      ]}
      image={item.image}
      imageAlt={item.title}
      footer={<PrevNextNav prev={prev} next={next} basePath="/community/coop" />}
    >
      <p>{item.excerpt}</p>
      {extraParagraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </ArticleLayout>
  );
}

/* ═══════════════════════════════════════════════
   DETAIL: 조합원 이야기 (일기/에세이)
   ═══════════════════════════════════════════════ */
function DailyDetail({ id }: { id: number }) {
  const item = DAILY_ENTRIES.find((e) => e.id === id);
  if (!item) return <NotFoundMessage backTo="/community/daily" label="조합원 이야기" />;

  const idx = DAILY_ENTRIES.findIndex((e) => e.id === id);
  const prev = idx > 0 ? DAILY_ENTRIES[idx - 1] : null;
  const next = idx < DAILY_ENTRIES.length - 1 ? DAILY_ENTRIES[idx + 1] : null;
  const mood = MOOD_MAP[item.mood] || { emoji: "📝", color: "#999" };

  return (
    <ArticleLayout
      backTo="/community/daily"
      backLabel="조합원 이야기 목록"
      badge={`${mood.emoji} ${item.mood}`}
      badgeClassName="bg-[#F0EDEA] text-[#4A5553]"
      title={item.title}
      metaItems={[
        { label: item.date },
        { label: item.author },
        { label: item.location },
      ]}
      image={item.image}
      imageAlt={item.title}
      footer={
        <>
          {/* Mood signature */}
          <div className="mt-10 pt-6 border-t border-[#EAE1D3] text-center">
            <span className="text-3xl">{mood.emoji}</span>
            <p className="text-sm text-[#7A8584] mt-2" style={serif}>
              오늘의 기분: <span style={{ color: mood.color, fontWeight: 600 }}>{item.mood}</span>
            </p>
          </div>
          <PrevNextNav prev={prev} next={next} basePath="/community/daily" />
        </>
      }
    >
      <p>{item.content}</p>
      <p>하루가 이렇게 지나간다. 특별한 것 없는 하루지만, 이런 하루가 모여 한 해가 되고, 인생이 된다. 건강하게, 이웃과 함께, 이 산골에서 오래오래 살고 싶다.</p>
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
          <p className="text-[#7A8584] text-lg mb-6" style={serif}>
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
      return <PublishedDetail key={`${type}/${numId}`} id={numId} type={type} />;
    case "coop":
      return <CoopDetail id={numId} />;
    case "daily":
      return <DailyDetail id={numId} />;
    default:
      return <NotFoundMessage backTo="/community" label="커뮤니티" />;
  }
}
