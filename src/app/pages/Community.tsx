import { useState } from "react";
import { Link, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUpRight, CalendarDays, Play, Search, Paperclip, Users, BookOpen, MapPin,
} from "lucide-react";
import { useSeniorMode } from "../components/SeniorModeContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { mediaUrl, postDate, postImage, type Post, type PostSearchField } from "../lib/api/posts";
import { PublicPostFeedback, PublicPostPagination, usePublicPosts } from "../hooks/public/usePosts";
import { ArticlePreview } from "../components/ArticlePreview";
import noticesHero from "../../assets/community/notices-hero.webp";
import pressHero from "../../assets/community/press-hero.webp";
import groupsHero from "../../assets/community/groups-hero.webp";
import activitiesHero from "../../assets/community/activities-hero.webp";
import coopHero from "../../assets/community/coop-hero.webp";

/* ─── Tab definitions ─── */
const TABS = [
  { key: "notices", label: "공지", path: "/notices" },
  { key: "press", label: "언론보도", path: "/community/press" },
  { key: "groups", label: "소모임", path: "/community/groups" },
  { key: "health", label: "우리의 활동", path: "/community" },
  { key: "coop", label: "지금 우리 조합은", path: "/community/resources" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const TAB_HEROES = {
  notices: { title: "공지사항", subtitle: "조합의 주요 안내와 소식을 전합니다", image: noticesHero },
  press: { title: "언론보도", subtitle: "외부 언론에 소개된 우리 조합 이야기", image: pressHero },
  groups: { title: "소모임", subtitle: "조합의 소모임과 참여 안내", image: groupsHero },
  health: { title: "우리의 활동", subtitle: "조합이 지역 주민과 함께한 건강활동과 모임을 소개합니다", image: activitiesHero },
  coop: { title: "지금 우리조합은", subtitle: "조합의 운영 현황과 소식", image: coopHero },
} satisfies Record<TabKey, { title: string; subtitle: string; image: string }>;

/* ═══════════════════════════════════════════════
   TAB CONTENT COMPONENTS
   ═══════════════════════════════════════════════ */

const COMMUNITY_BOARDS = {
  notices: { board: "notices", label: "공지사항", searchLabel: "공지 검색" },
  press: { board: "media-docs", label: "언론보도", searchLabel: "언론보도 검색" },
  health: { board: "events", label: "우리의 활동", searchLabel: "우리의 활동 검색" },
} as const;

function HealthActivityCards({ items, isSenior }: { items: Post[]; isSenior: boolean }) {
  return (
    <ul aria-label="우리의 활동 게시물 목록" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((post) => {
        const image = postImage(post);
        const isVideo = post.kind === "video";
        const summary = post.summaryNormal;
        const date = post.eventDate || postDate(post);
        const status = post.recruitStatus === "안내만" ? "" : post.recruitStatus;

        return (
          <li key={post.id} className="flex min-w-0">
            <article className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#DEE5DB] bg-white transition-colors hover:border-[#8EA995]">
              <Link
                to={`/community/health/${post.id}`}
                className="group flex flex-1 flex-col rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1F4B43]"
              >
                <div className={`relative grid aspect-[16/10] place-items-center overflow-hidden border-b border-[#E5EBE1] ${isVideo ? "bg-[#203A32]" : "bg-[#EDF2E9]"}`}>
                  {image ? (
                    <ImageWithFallback src={image} alt="" loading="lazy" className={`absolute inset-0 h-full w-full ${isVideo ? "object-contain" : "object-cover"}`} />
                  ) : (
                    <CalendarDays aria-hidden="true" size={44} strokeWidth={1.25} className={isVideo ? "text-white/70" : "text-[#527065]"} />
                  )}
                  {isVideo && (
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#1F4B43]">
                      <Play aria-hidden="true" size={12} fill="currentColor" /> 영상
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#315F50]">
                      <CalendarDays aria-hidden="true" size={16} className="shrink-0" />
                      {!post.eventDate && <span className="sr-only">게시일 </span>}
                      <time dateTime={date}>{date}</time>
                      {post.eventDate && post.eventTime && <span>{post.eventTime}</span>}
                    </span>
                    {status && (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status === "모집중" ? "bg-[#E4EFE4] text-[#285B43]" : "bg-[#F1EEE8] text-[#695B49]"}`}>
                        {status}
                      </span>
                    )}
                  </div>
                  <h3 className={`mt-2 break-keep font-bold leading-snug text-[#1F2623] group-hover:text-[#1F4B43] ${isSenior ? "text-2xl" : "text-xl"}`}>{post.title}</h3>
                  {summary && <p className="mt-2 line-clamp-2 break-keep text-sm leading-relaxed text-[#56645D]">{summary}</p>}
                  {post.location && (
                    <p className="mt-3 flex items-start gap-1.5 text-sm text-[#43564D]">
                      <MapPin aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                      <span className="sr-only">장소 </span>{post.location}
                    </p>
                  )}
                  <div className="mt-auto pt-4">
                    <span className="flex items-center justify-between gap-2 border-t border-[#E7ECE5] pt-3 text-sm font-semibold text-[#1F4B43]">
                      {isVideo ? "영상 보기" : "활동 자세히 보기"} <ArrowUpRight aria-hidden="true" size={17} />
                    </span>
                  </div>
                </div>
              </Link>
              {post.attachmentUpload && (
                <a href={mediaUrl(post.attachmentUpload)} aria-label={`${post.title} 첨부파일 다운로드`} className="flex items-center gap-2 border-t border-[#E7ECE5] px-5 py-3 text-sm font-medium text-[#315347] hover:bg-[#F0F3EC] focus-visible:outline-2 focus-visible:-outline-offset-2">
                  <Paperclip aria-hidden="true" size={15} /> 첨부파일 받기
                </a>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}

function CommunityBoardTab({ type, isSenior }: { type: keyof typeof COMMUNITY_BOARDS; isSenior: boolean }) {
  const { board, label, searchLabel } = COMMUNITY_BOARDS[type];
  const [keyword, setKeyword] = useState("");
  const [searchField, setSearchField] = useState<PostSearchField>("title");
  const [search, setSearch] = useState<{ q: string; searchField?: PostSearchField }>({ q: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = usePublicPosts(board, { page, pageSize, ...search });
  const items = query.items;

  return (
    <div>
      <form
        role="search"
        aria-label={searchLabel}
        className="mb-6 grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-xl bg-[#F0F3EC] p-3 sm:flex sm:items-center sm:justify-center sm:p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch({ q: keyword.trim(), searchField });
          setPage(1);
        }}
      >
        <select
          aria-label="검색 기준"
          value={searchField}
          onChange={(event) => setSearchField(event.target.value === "author" ? "author" : "title")}
          className="min-h-11 rounded-md border border-[#CCD6CA] bg-white px-2 text-sm text-[#1F2623]"
        >
          <option value="title">제목</option>
          <option value="author">작성자</option>
        </select>
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <Search aria-hidden="true" size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-[#C0B8A8]" />
          <input
            type="search"
            value={keyword}
            maxLength={200}
            onChange={(event) => setKeyword(event.target.value)}
            aria-label={searchLabel}
            placeholder="검색어를 입력해 주세요"
            className="min-h-11 w-full rounded-md border border-[#CCD6CA] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#1F4B43] focus:outline-none"
          />
        </div>
        <div className="col-span-2 flex justify-end gap-2">
          <button type="submit" className="min-h-11 rounded-md bg-[#1F4B43] px-4 text-sm font-semibold text-white hover:bg-[#315D50]">검색</button>
          <button
            type="button"
            className="min-h-11 rounded-md border border-[#CCD6CA] bg-white px-4 text-sm font-semibold text-[#1F4B43] hover:bg-[#F7FAF6]"
            onClick={() => {
              setKeyword("");
              setSearchField("title");
              setSearch({ q: "" });
              setPage(1);
            }}
          >초기화</button>
        </div>
      </form>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm tabular-nums text-[#626965]" aria-live="polite">
          {query.meta && (
            <>총 <strong className="font-semibold text-[#1F4B43]">{query.meta.total}</strong>건{query.meta.totalPages ? ` · ${page} / ${query.meta.totalPages}쪽` : ""}</>
          )}
        </p>
        <select
          aria-label="페이지당 게시물 수"
          value={pageSize}
          onChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(1);
          }}
          className="rounded-md border border-[#CCD6CA] bg-white px-2 py-2 text-sm text-[#40534A]"
        >
          {[10, 20, 50].map((size) => <option key={size} value={size}>{size}개씩 보기</option>)}
        </select>
      </div>
      <PublicPostFeedback query={query} emptyMessage={search.q ? "검색 결과가 없습니다." : "표시할 게시물이 없습니다."} />

      {items.length > 0 && (type === "health" ? (
        <HealthActivityCards items={items} isSenior={isSenior} />
      ) : (
          <table className="w-full table-fixed border-t-2 border-[#315347] text-left">
            <caption className="sr-only">{label} 게시물 목록</caption>
            <colgroup>
              <col />
              <col className="hidden w-32 sm:table-column" />
              <col className="hidden w-20 sm:table-column" />
              <col className="w-23 sm:w-28" />
              <col className="w-16 sm:w-24" />
            </colgroup>
            <thead className="border-b border-[#D7DCD7] bg-[#F0F3EC] text-sm text-[#40534A]">
              <tr>
                <th scope="col" className="px-3 py-3 font-semibold sm:px-4">제목</th>
                <th scope="col" className="hidden px-2 py-3 text-center font-semibold sm:table-cell">작성자</th>
                <th scope="col" className="hidden px-2 py-3 text-center font-semibold sm:table-cell">조회수</th>
                <th scope="col" className="px-2 py-3 text-center font-semibold">등록일</th>
                <th scope="col" className="px-1 py-3 text-center text-xs font-semibold sm:text-sm">첨부파일</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] border-b border-[#D7DCD7]">
              {items.map((post) => {
                const date = postDate(post);
                const author = post.authorName ?? (post.source.trim() || "관리자");
                const title = (
                  <Link
                    to={`/community/${type}/${post.id}`}
                    className={`inline-block break-words rounded-sm font-semibold text-[#1F2623] underline-offset-4 hover:text-[#1F4B43] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4B43] ${isSenior ? "text-lg" : "text-base"}`}
                  >
                    {post.title}
                  </Link>
                );

                return (
                  <tr key={post.id} className="bg-white/55 transition-colors hover:bg-[#F1F5EE]">
                    <td className="px-3 py-4 sm:px-4">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        {post.isPinned && <span className="rounded bg-[#E6EEE3] px-1.5 py-0.5 text-xs font-semibold text-[#34574B]">공지</span>}
                        {type === "notices" && post.id === 12 ? (
                          <ArticlePreview title={post.title} body={<p>{post.summaryNormal}</p>}>
                            {title}
                          </ArticlePreview>
                        ) : title}
                        {post.kind === "video" && <span className="text-xs text-[#626965]">영상</span>}
                        {post.attachmentUpload && <span role="img" aria-label="첨부파일 있음" className="self-center text-[#626965]"><Paperclip size={13} aria-hidden="true" /></span>}
                      </div>
                      <p className="mt-1 break-words text-xs text-[#626965] sm:hidden">작성자 {author}</p>
                    </td>
                    <td className="hidden px-2 py-4 text-center text-sm break-words text-[#626965] sm:table-cell">
                      {author}
                    </td>
                    <td className="hidden px-2 py-4 text-center text-sm tabular-nums text-[#626965] sm:table-cell">
                      {post.viewCount.toLocaleString("ko-KR")}
                    </td>
                    <td className="px-2 py-4 text-center text-xs tabular-nums text-[#626965] sm:text-sm">
                      <time dateTime={date} className="whitespace-nowrap">{date}</time>
                    </td>
                    <td className="px-1 py-2 text-center text-sm text-[#626965]">
                      {post.attachmentUpload ? (
                        <a
                          href={mediaUrl(post.attachmentUpload)}
                          aria-label={`${post.title} 첨부파일 다운로드`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center gap-1 rounded-md px-2 text-[#315347] hover:bg-[#E6EEE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4B43]"
                        >
                          <Paperclip size={16} aria-hidden="true" />
                          <span className="hidden text-xs sm:inline">받기</span>
                        </a>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
      ))}
      <PublicPostPagination page={page} pages={query.meta?.totalPages} onChange={setPage} />
    </div>
  );
}

/* ─── 조합 탭 (신문 스타일) ─── */
function CoopTab() {
  const [page, setPage] = useState(1);
  const query = usePublicPosts("coop-stories", { page, pageSize: 5 });
  const [featured, ...rest] = query.items;
  const featuredImage = featured && postImage(featured);
  const featuredSummary = featured?.summaryNormal;

  return (
    <div>
      {/* Masthead */}
      <div className="text-center border-b-[3px] border-[#1F2623] pb-4 mb-0">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="flex-1 h-px bg-[#1F2623]" />
          <p className="text-xs text-[#7A8584] tracking-widest">
            조합 소식지
          </p>
          <div className="flex-1 h-px bg-[#1F2623]" />
        </div>
        <h2 className="text-[#1F2623] text-2xl md:text-3xl tracking-tight" style={{ fontWeight: 900 }}>
          우리 조합 이야기
        </h2>
        <p className="text-xs text-[#999] mt-1">
          조합원과 함께 만들어가는 소식
        </p>
      </div>
      <div className="h-px bg-[#1F2623]/20" />

      <PublicPostFeedback query={query} />
      {featured && <Link to={`/community/coop/${featured.id}`} className="block py-8 border-b border-[#D6CCBC] group cursor-pointer">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={14} className="text-[#1F4B43]" />
          <span className="text-xs text-[#1F4B43] tracking-wider uppercase" style={{ fontWeight: 700 }}>{featured.category}</span>
        </div>
        {/* Featured image */}
        {featuredImage && <div className="relative rounded-xl overflow-hidden mb-5 h-56 md:h-72">
          <ImageWithFallback src={featuredImage} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </div>}
        <h3 className="text-[#1F2623] text-xl md:text-2xl mb-4 leading-snug group-hover:text-[#1F4B43] transition-colors" style={{ fontWeight: 800 }}>
          {featured.title}
        </h3>
        {/* Drop cap style */}
        {featuredSummary && <div className="text-[#4A5553] leading-[1.9] text-sm md:text-base">
          <span className="float-left text-5xl text-[#1F4B43] mr-3 mt-1 leading-none" style={{ fontWeight: 900 }}>
            {featuredSummary.charAt(0)}
          </span>
          {featuredSummary.slice(1)}
        </div>}
        <div className="flex items-center gap-3 mt-5 text-xs text-[#999]">
          <span style={{ fontWeight: 600 }}>{featured.authorName ?? (featured.source.trim() || "관리자")}</span>
          <span className="w-px h-3 bg-[#DDD]" />
          <time dateTime={postDate(featured)}>{postDate(featured)}</time>
        </div>
      </Link>}

      {/* Other articles with images */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        {rest.map((a, i) => {
          const image = postImage(a);
          return (
            <Link
              key={a.id}
              to={`/community/coop/${a.id}`}
              className={`block py-6 cursor-pointer group ${
                i % 2 === 0 ? "md:border-r md:border-[#D6CCBC] md:pr-6" : "md:pl-6"
              } ${i < rest.length - 2 ? "border-b border-[#EAE1D3]" : ""} ${i === rest.length - 2 ? "border-b border-[#EAE1D3] md:border-b-0" : ""}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] text-[#7A8584] tracking-wider uppercase" style={{ fontWeight: 600 }}>{a.category}</span>
              </div>
              {/* Thumbnail image */}
              {image && <div className="relative rounded-lg overflow-hidden mb-3 h-36">
                <ImageWithFallback src={image} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>}
              <h4 className="text-[#1F2623] mb-2 leading-snug group-hover:text-[#1F4B43] transition-colors" style={{ fontWeight: 700 }}>
                {a.title}
              </h4>
              <p className="text-[#666] text-xs leading-relaxed line-clamp-3 mb-3">
                {a.summaryNormal}
              </p>
              <div className="flex items-center gap-2 text-[10px] text-[#999]">
                <span style={{ fontWeight: 600 }}>{a.authorName ?? (a.source.trim() || "관리자")}</span>
                <span className="w-px h-2.5 bg-[#DDD]" />
                <time dateTime={postDate(a)}>{postDate(a)}</time>
              </div>
            </Link>
          );
        })}
      </div>
      <PublicPostPagination page={page} pages={query.meta?.totalPages} onChange={setPage} />
    </div>
  );
}

function GroupsTab() {
  return (
    <section className="rounded-2xl border border-[#DEE5DB] bg-white px-6 py-12 text-center md:py-16">
      <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-[#EAF1E7] text-[#315F50]">
        <Users aria-hidden="true" size={24} />
      </span>
      <h2 className="text-lg font-bold text-[#1F2623]">소모임 준비 중입니다</h2>
      <p className="mt-2 text-sm text-[#56645D]">모임 일정과 참여 방법은 이곳에서 안내할 예정입니다.</p>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════ */
export function CommunityPage() {
  const { isSenior } = useSeniorMode();
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, "");
  const activeTab = TABS.find((tab) => tab.path === path)?.key ?? "health";

  const hero = TAB_HEROES[activeTab];

  return (
    <div className="contents">
      {/* Hero */}
      <section className="subpage-hero-height relative isolate flex items-center overflow-hidden bg-[#1F4B43] pb-12">
        <img src={hero.image} alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#10241D]/65" />
        <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-6">
          <h1 className="text-white text-[28px] md:text-[36px] mb-3 text-center" style={{ fontWeight: 700 }}>
            {hero.title}
          </h1>
          <p className="text-white/90 text-center">{hero.subtitle}</p>
        </div>
      </section>

      {/* Floating Tab Navigation — overlapping both sections */}
      <div
        className="relative z-10 -mt-12 mb-0"
        style={{
          background: "linear-gradient(to bottom, transparent 3rem, #FAF9F6 3rem)",
        }}
      >
        <div className="max-w-[1248px] mx-auto px-5 sm:px-6">
          {/* Editorial newspaper-style navigation */}
          <nav aria-label="커뮤니티 바로가기" className="rounded-2xl shadow-[0_2px_20px_rgba(0,0,0,0.06)] px-3 sm:px-6 py-3 sm:py-4 bg-[#f9f8f5]">
            {/* Desktop: horizontal editorial layout */}
            <div className="hidden grid-cols-5 divide-x divide-[#D6CCBC]/60 md:grid">
              {TABS.map((t) => {
                const isActive = activeTab === t.key;
                return (
                  <div key={t.key} className="flex justify-center">
                    <Link
                      to={t.path}
                      aria-current={isActive ? "page" : undefined}
                      className="group relative w-full px-2 py-2.5 text-center"
                    >
                      <span
                        className={`relative z-10 text-base tracking-wide transition-colors duration-300 ${isActive ? "text-[#1F2623]" : "text-[#57736C] hover:text-[#1F4B43]"}`}
                        style={{
                          fontWeight: isActive ? 700 : 400,
                        }}
                      >
                        {t.label}
                      </span>
                      {/* Animated underline */}
                      {isActive && (
                        <motion.div
                          layoutId="editorialUnderline"
                          className="absolute bottom-0.5 left-1/2 h-0.5 w-12 -translate-x-1/2 bg-[#1F4B43]"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      {/* Hover underline (non-active) */}
                      {!isActive && (
                        <span className="absolute bottom-0.5 left-1/2 h-px w-0 -translate-x-1/2 bg-[#1F4B43]/30 transition-[width] duration-300 group-hover:w-12" />
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Mobile: single-line scroll layout */}
            <div
              className="flex md:hidden items-center flex-nowrap overflow-x-auto overflow-y-hidden scrollbar-hide"
            >
              {TABS.map((t, idx) => {
                const isActive = activeTab === t.key;
                return (
                  <div key={t.key} className="flex items-center shrink-0">
                    {idx > 0 && (
                      <div className="w-px h-3.5 bg-[#D6CCBC]/50 mx-0.5 shrink-0" />
                    )}
                    <Link
                      to={t.path}
                      aria-current={isActive ? "page" : undefined}
                      className="relative px-3 py-2 cursor-pointer shrink-0"
                    >
                      <span
                        className={`whitespace-nowrap text-sm tracking-wide transition-colors duration-300 ${
                          isActive
                            ? "text-[#1F2623]"
                            : "text-[#9A9E9D]"
                        }`}
                        style={{
                          fontWeight: isActive ? 700 : 400,
                        }}
                      >
                        {t.label}
                      </span>
                      {isActive && (
                        <motion.div
                          layoutId="editorialUnderlineMobile"
                          className="absolute bottom-0.5 left-3 right-3 h-[1.5px] bg-[#1F4B43]"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {/* Content area */}
      <section
        className="pt-6 md:pt-10 pb-10 md:pb-16 bg-[#FAF9F6]"
      >
        <div className={`mx-auto px-5 sm:px-6 ${
          activeTab === "coop"
            ? "max-w-[900px]"
            : "max-w-[1100px]"
        }`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              {(activeTab === "notices" || activeTab === "press" || activeTab === "health") && (
                <CommunityBoardTab type={activeTab} isSenior={isSenior} />
              )}
              {activeTab === "coop" && <CoopTab />}
              {activeTab === "groups" && <GroupsTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
