import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import type { Variants } from "motion/react";
import {
  ChevronRight, Search, Eye, Clock, Bell, Paperclip,
  ArrowRight, Users, Heart, Newspaper,
  BookOpen, Camera, MapPin,
} from "lucide-react";
import { useSeniorMode } from "../components/SeniorModeContext";
import { PostViews } from "../components/PostViews";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { V, C } from "../components/shared";
import { POST_CATEGORIES, postDate, postImage } from "../lib/api/posts";
import { PublicPostFeedback, PublicPostPagination, usePublicPosts } from "../hooks/public/usePosts";
import { ArticlePreview } from "../components/ArticlePreview";

/* ─── Animation helpers ─── */
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } };
function Anim({ children, className = "", revealOnMount = false }: { children: React.ReactNode; className?: string; revealOnMount?: boolean }) {
  return (
    <motion.div
      initial="hidden"
      animate={revealOnMount ? "visible" : undefined}
      whileInView={revealOnMount ? undefined : "visible"}
      viewport={{ once: true, margin: "-40px" }}
      variants={stagger}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Tab definitions ─── */
const TABS = [
  { key: "notices", label: "공지", icon: Bell },
  { key: "press", label: "언론보도", icon: Newspaper },
  { key: "health", label: "건강활동 및 모임", icon: Heart },
  { key: "coop", label: "지금 우리 조합은", icon: Users },
  { key: "daily", label: "조합원 이야기", icon: Camera },
] as const;
type TabKey = (typeof TABS)[number]["key"];

/* ─── Mock data: 조합 ─── */
export const COOP_ARTICLES = [
  { id: 1, column: "이사장 칼럼", title: "의료는 상품이 아니라 권리입니다", author: "김동현 이사장", date: "2026.03.01", excerpt: "우리 조합이 첫발을 내딛은 지 어느덧 6개월이 지났습니다. 처음 마을회관에 모여 '우리 마을에도 병원이 있으면 좋겠다'고 이야기를 나누던 그 날이 엊그제 같습니다. 의료는 사고파는 상품이 아니라, 누구에게나 보장되어야 할 기본 권리입니다. 멀리 있는 큰 병원이 아니라, 가까이서 믿을 수 있는 우리 동네 의원을 만들겠습니다.", featured: true, image: "https://images.unsplash.com/photo-1771411068337-dce562770ca7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb3JlYW4lMjBydXJhbCUyMHZpbGxhZ2UlMjBjb21tdW5pdHklMjBtZWV0aW5nfGVufDF8fHx8MTc3Mjk1MjU0M3ww&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 2, column: "조합원 이야기", title: "\"출자금 5만 원으로 마을이 바뀌었어요\"", author: "이춘자 조합원 (78세)", date: "2026.02.25", excerpt: "버스를 두 번 갈아타야 병원에 갈 수 있었던 산골마을. 이춘자 할머니는 '5만 원 출자금이 아까울 리가 있겠냐'며 웃었다. 방문진료를 받고 나서 혈압약도 제때 받게 되었고, 건강교실에서 이웃들과 함께 스트레칭도 한다.", featured: false, image: "https://images.unsplash.com/photo-1730471263121-a14c0b6d515e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb3JlYW4lMjBncmFuZG1vdGhlciUyMHRyYWRpdGlvbmFsJTIwaG9tZXxlbnwxfHx8fDE3NzI5NTI1NDd8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 3, column: "운영 보고", title: "2025년 4분기 운영 실적 보고", author: "사무국", date: "2026.02.18", excerpt: "조합원 수 512명, 출자금 총액 8,640만 원, 건강교실 수료 인원 87명, 방문진료 상담 건수 234건. 밝음의원 개원 준비 진척률 78%. 상반기 개원 목표 달성을 위해 의료 인력 충원과 시설 인허가 절차를 진행 중입니다.", featured: false, image: "https://images.unsplash.com/photo-1751977979590-3554dd691c5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlbGRlcmx5JTIwY29vcGVyYXRpdmUlMjBoZWFsdGhjYXJlJTIwZGlzY3Vzc2lvbnxlbnwxfHx8fDE3NzI5NTI1NDR8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 4, column: "조합원 이야기", title: "귀촌 후 찾은 우리 동네 건강 공동체", author: "박성호 조합원 (52세)", date: "2026.02.10", excerpt: "서울에서 30년 직장생활을 마치고 고향으로 돌아왔다. 동네에 의원 하나 없는 게 가장 불안했는데, 의료협동조합이 생기면서 마음이 놓였다. 조합 활동을 하며 마을 어르신들과도 가까워졌다.", featured: false, image: "https://images.unsplash.com/photo-1765671778226-b2f158b07d08?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZW5pb3IlMjBjb21tdW5pdHklMjBnYXRoZXJpbmclMjB3YXJtfGVufDF8fHx8MTc3Mjk1MjU0NXww&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 5, column: "이사장 칼럼", title: "함께 걸어온 1년, 함께 만들 내일", author: "김동현 이사장", date: "2026.01.28", excerpt: "한 사람의 큰 기부보다 오백 명의 작은 출자가 더 큰 힘을 발휘합니다. 우리의 1년은 그것을 증명했습니다.", featured: false, image: "https://images.unsplash.com/photo-1707525662674-22952124ada8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxydXJhbCUyMEtvcmVhJTIwZmFybWluZyUyMHZpbGxhZ2UlMjBtb3JuaW5nfGVufDF8fHx8MTc3Mjk1MjU0NXww&ixlib=rb-4.1.0&q=80&w=1080" },
];

/* ─── Mock data: 오늘의 하루 ─── */
export const DAILY_ENTRIES = [
  { id: 1, title: "눈 오는 날, 진료소 가는 길", author: "이춘자 (78세)", location: "홍천군 내면", date: "2026.03.07", content: "오늘은 눈이 많이 왔다. 옛날 같으면 병원 갈 엄두도 못 냈을 텐데, 선생님이 집까지 와주셔서 고마웠다. 혈압은 130이라 괜찮다고 하셨다. 따뜻한 차 한 잔 대접하고 이야기도 나눴다. 눈 쌓인 마당을 함께 보며 '이 동네 참 좋다'고 하셨다. 나도 그렇게 생각한다.", mood: "감사", image: "https://images.unsplash.com/photo-1707525662674-22952124ada8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxydXJhbCUyMEtvcmVhJTIwZmFybWluZyUyMHZpbGxhZ2UlMjBtb3JuaW5nfGVufDF8fHx8MTc3Mjk1MjU0NXww&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 2, title: "건강교실 첫 날", author: "박순영 (72세)", location: "인제군 기린면", date: "2026.03.05", content: "오늘 처음으로 건강교실에 갔다. 스트레칭을 배웠는데 생각보다 어렵지 않았다. 옆에 앉은 김 할머니와 웃으면서 따라 했다. 선생님이 '매일 10분만 하면 무릎이 한결 나아질 거'라고 하셨다. 집에 와서 저녁에 한 번 더 해봤다.", mood: "즐거움", image: "https://images.unsplash.com/photo-1692372372810-c848c9cca1c5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlbGRlcmx5JTIwaGVhbHRoJTIwY2xhc3MlMjBzdHJldGNoaW5nJTIwZXhlcmNpc2V8ZW58MXx8fHwxNzcyOTUyNTQ2fDA&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 3, title: "마을회관에서 만난 사람들", author: "최동수 (81세)", location: "양구군 해안면", date: "2026.03.03", content: "조합 모임이 있어서 마을회관에 갔다. 오랜만에 이웃들을 만나니 반가웠다. 밝음의원이 곧 문을 연다는 소식에 다들 기뻐했다. 나처럼 허리가 안 좋은 사람이 많은데, 가까운 곳에 의원이 있으면 참 좋겠다. 돌아오는 길에 하늘이 맑아서 기분이 좋았다.", mood: "기대", image: "https://images.unsplash.com/photo-1765671778226-b2f158b07d08?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZW5pb3IlMjBjb21tdW5pdHklMjBnYXRoZXJpbmclMjB3YXJtfGVufDF8fHx8MTc3Mjk1MjU0NXww&ixlib=rb-4.1.0&q=80&w=1080" },
  { id: 4, title: "텃밭 정리하며 생각한 것들", author: "김영순 (75세)", location: "평창군 봉평면", date: "2026.02.28", content: "봄이 오려는지 땅이 조금씩 녹고 있다. 텃밭을 정리하다가 허리가 아파서 쉬었다. 예전에는 참고 일했는데, 요즘은 건강교실에서 배운 대로 쉬었다가 다시 한다. 몸이 보내는 신호에 귀 기울이라고 선생님이 말씀하셨다. 그 말이 맞는 것 같다.", mood: "평온", image: "https://images.unsplash.com/photo-1761453353783-ca638737cf99?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb3JlYW4lMjBjb3VudHJ5c2lkZSUyMGdhcmRlbiUyMHNwcmluZ3xlbnwxfHx8fDE3NzI5NTI1NDZ8MA&ixlib=rb-4.1.0&q=80&w=1080" },
];
export const MOOD_MAP: Record<string, { emoji: string; color: string }> = {
  "감사": { emoji: "🙏", color: "#C87C5A" },
  "즐거움": { emoji: "😊", color: "#6E958B" },
  "기대": { emoji: "✨", color: "#1F4B43" },
  "평온": { emoji: "🍃", color: "#5B8F8B" },
};

/* ═══════════════════════════════════════════════
   TAB CONTENT COMPONENTS
   ═══════════════════════════════════════════════ */

/* ─── 공지 탭 (수평 카드 아카이브 스타일) ─── */
function NoticesTab({ isSenior }: { isSenior: boolean }) {
  const [params] = useSearchParams();
  const [noticeCat, setNoticeCat] = useState(params.get("kind") === "video" ? "영상" : "전체");
  const [search, setSearch] = useState("");
  const [noticeMobileCatOpen, setNoticeMobileCatOpen] = useState(false);
  const noticeMobileCatRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const NOTICE_CATS = ["전체", "일반", "긴급", "조합원", "영상"];
  const query = usePublicPosts("notices", {
    page, q: search, kind: noticeCat === "영상" ? "video" : noticeCat === "전체" ? undefined : "general",
    category: ["긴급", "조합원"].includes(noticeCat) ? noticeCat : undefined,
  });
  const filtered = query.items;

  useEffect(() => {
    if (!noticeMobileCatOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!noticeMobileCatRef.current) return;
      if (!noticeMobileCatRef.current.contains(event.target as Node)) {
        setNoticeMobileCatOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [noticeMobileCatOpen]);

  const formatDate = (d: string) => {
    if (!d || d.includes(".")) return d;
    const [y, m, dd] = d.split("-");
    return `${y}년 ${parseInt(m)}월 ${parseInt(dd)}일`;
  };

  return (
    <div>
      {/* Filter row */}
      <div className="mb-10 pb-6 border-b border-[#E5E0D8]">
        <div className="hidden md:flex items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            {NOTICE_CATS.map((cat, idx) => (
              <div key={cat} className="flex items-center">
                {idx > 0 ? (
                  <div className="w-px h-4 bg-[#D6CCBC]/60 mx-1" />
                ) : null}
                <button
                  onClick={() => { setNoticeCat(cat); setPage(1); }}
                  className="relative px-4 py-2 cursor-pointer group"
                >
                  <span
                    className={`text-sm tracking-wide transition-colors duration-300 ${
                      noticeCat === cat
                        ? "text-[#1F2623]"
                        : "text-[#9A9E9D] hover:text-[#1F4B43]"
                    }`}
                    style={{
                      fontFamily: "'Noto Serif KR', serif",
                      fontWeight: noticeCat === cat ? 700 : 400,
                    }}
                  >
                    {cat}
                  </span>
                  {noticeCat === cat ? (
                    <motion.div
                      layoutId="noticeFilter"
                      className="absolute bottom-0 left-4 right-4 h-[2px] bg-[#1F4B43]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  ) : null}
                </button>
              </div>
            ))}
          </div>

          <div className="relative w-full max-w-[240px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C0B8A8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="공지 검색"
              placeholder="검색..."
              className="w-full pl-9 pr-4 py-2.5 bg-transparent border-b border-[#D6CCBC] text-sm focus:outline-none focus:border-[#1F4B43] transition-colors placeholder:text-[#C0B8A8]"
            />
          </div>
        </div>

        <div className="md:hidden flex items-end gap-3">
          <div className="relative w-[42%] shrink-0" ref={noticeMobileCatRef}>
            <label className="block text-[11px] text-[#999] mb-1" style={{ fontWeight: 600 }}>
              카테고리
            </label>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={noticeMobileCatOpen}
              onClick={() => setNoticeMobileCatOpen((open) => !open)}
              className="flex w-full items-center justify-between px-3 py-2.5 bg-transparent border-b border-[#D6CCBC] text-sm text-[#1F2623] focus:outline-none"
              style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 500 }}
            >
              <span>{noticeCat}</span>
              <ChevronRight
                size={16}
                className={`text-[#555] transition-transform ${noticeMobileCatOpen ? "rotate-[270deg]" : "rotate-90"}`}
              />
            </button>
            <AnimatePresence>
              {noticeMobileCatOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-0 right-0 top-full mt-2 z-20 overflow-hidden rounded-xl border border-[#D6CCBC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)]"
                >
                  <div role="listbox" className="py-1">
                    {NOTICE_CATS.map((cat) => {
                      const isActive = noticeCat === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setNoticeCat(cat); setPage(1);
                            setNoticeMobileCatOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                            isActive
                              ? "bg-[#1F4B43] text-white"
                              : "text-[#1F2623] hover:bg-[#F7F2E8]"
                          }`}
                          style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: isActive ? 600 : 500 }}
                        >
                          <span>{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C0B8A8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="공지 검색"
              placeholder="검색..."
              className="w-full pl-9 pr-4 py-2.5 bg-transparent border-b border-[#D6CCBC] text-sm focus:outline-none focus:border-[#1F4B43] transition-colors placeholder:text-[#C0B8A8]"
            />
          </div>
        </div>
      </div>

      <PublicPostFeedback query={query} emptyMessage="검색 결과가 없습니다." />

      {/* 2-column horizontal card grid */}
      {filtered.length > 0 && (
      <Anim revealOnMount key={`${noticeCat}-${search}`} className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
        {filtered.map((n) => {
          const isVideo = n.kind === "video" && !!n.videoId;
          const isPosterNotice = n.id === 11 || n.id === 12;
          const title = n.title;
          const summary = isSenior ? n.summarySenior || n.summaryNormal : n.summaryNormal;
          const source = isVideo ? n.source || "영상" : n.category;
          const noticeCard = (
              <Link to={`/community/notices/${n.id}`} className="group flex w-full gap-5 text-left">
                {/* Image / Video */}
                <div className={`w-[42%] shrink-0 rounded-lg overflow-hidden aspect-[4/3] ${isPosterNotice ? "bg-[#F7F0D8]" : ""}`}>
                  {isVideo ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${n.videoId}?autoplay=1&mute=1&loop=1&playlist=${n.videoId}&controls=0&modestbranding=1&rel=0&playsinline=1`}
                      title={title}
                      allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" tabIndex={-1}
                      className="pointer-events-none h-full w-full border-0"
                    />
                  ) : postImage(n) && (
                    <ImageWithFallback
                      src={postImage(n)}
                      alt={title}
                      className={`w-full h-full transition-transform duration-700 ${isPosterNotice ? "object-contain" : "object-cover group-hover:scale-105"}`}
                    />
                  )}
                </div>
                {/* Text content */}
                <div className="flex-1 flex flex-col justify-between py-0.5">
                  <div>
                    <span className="text-[12px] text-[#7A8584] mb-2 block" style={{ fontWeight: 500 }}>
                      {source}
                    </span>
                    <h4 className="text-[#1F2623] text-[15px] leading-snug mb-2 group-hover:text-[#1F4B43] transition-colors line-clamp-2" style={{ fontWeight: 700 }}>
                      {title}
                    </h4>
                    <p className="text-[#8C8C8C] text-[13px] leading-relaxed line-clamp-2">
                      {summary}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[12px] text-[#ABABAB]">
                    <span>{formatDate(postDate(n))}</span>
                    <PostViews count={n.viewCount} />
                    <span className="flex items-center gap-1 text-[#7A8584] group-hover:text-[#1F4B43] transition-colors" style={{ fontWeight: 500 }}>
                      {isVideo ? "영상 보기" : "이야기 보기"} <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </Link>
          );

          return (
            <motion.div key={n.id} variants={fadeUp}>
              {n.id === 12 ? (
                <ArticlePreview title={n.title} body={<p>{summary}</p>}>
                  {noticeCard}
                </ArticlePreview>
              ) : noticeCard}
            </motion.div>
          );
        })}
      </Anim>
      )}
      <PublicPostPagination page={page} pages={query.meta?.totalPages} onChange={setPage} />
    </div>
  );
}

/* ─── 언론보도 탭 (수평 카드 아카이브 스타일) ─── */
function PressTab({ isSenior }: { isSenior: boolean }) {
  const [params] = useSearchParams();
  const [pressCat, setPressCat] = useState(params.get("kind") === "video" ? "영상" : "전체");
  const [pressSearch, setPressSearch] = useState("");
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const mobileCatRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const PRESS_CATS = ["전체", "일반", "영상", ...POST_CATEGORIES["media-docs"]];
  const query = usePublicPosts("media-docs", {
    page, q: pressSearch, kind: pressCat === "영상" ? "video" : pressCat === "일반" ? "general" : undefined,
    category: POST_CATEGORIES["media-docs"].includes(pressCat) ? pressCat : undefined,
  });
  const filtered = query.items;

  useEffect(() => {
    if (!mobileCatOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!mobileCatRef.current) return;
      if (!mobileCatRef.current.contains(event.target as Node)) {
        setMobileCatOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [mobileCatOpen]);

  return (
    <div>
      {/* Category filter row */}
      <div className="mb-10 pb-6 border-b border-[#E5E0D8]">
        <div className="hidden md:flex items-center gap-1">
          {PRESS_CATS.map((cat, idx) => (
            <div key={cat} className="flex items-center">
              {idx > 0 && <div className="w-px h-4 bg-[#D6CCBC]/60 mx-1" />}
              <button
                onClick={() => { setPressCat(cat); setPage(1); }}
                className="relative px-4 py-2 cursor-pointer group"
              >
                <span
                  className={`text-sm tracking-wide transition-colors duration-300 ${
                    pressCat === cat ? "text-[#1F2623]" : "text-[#9A9E9D] hover:text-[#1F4B43]"
                  }`}
                  style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: pressCat === cat ? 700 : 400 }}
                >
                  {cat}
                </span>
                {pressCat === cat && (
                  <motion.div
                    layoutId="pressFilter"
                    className="absolute bottom-0 left-4 right-4 h-[2px] bg-[#1F4B43]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            </div>
          ))}
        </div>

        <div className="md:hidden flex items-end gap-3">
          <div className="relative w-[42%] shrink-0" ref={mobileCatRef}>
            <label className="block text-[11px] text-[#999] mb-1" style={{ fontWeight: 600 }}>
              카테고리
            </label>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={mobileCatOpen}
              onClick={() => setMobileCatOpen((open) => !open)}
              className="flex w-full items-center justify-between px-3 py-2.5 bg-transparent border-b border-[#D6CCBC] text-sm text-[#1F2623] focus:outline-none"
              style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 500 }}
            >
              <span>{pressCat}</span>
              <ChevronRight
                size={16}
                className={`text-[#555] transition-transform ${mobileCatOpen ? "rotate-[270deg]" : "rotate-90"}`}
              />
            </button>
            <AnimatePresence>
              {mobileCatOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-0 right-0 top-full mt-2 z-20 overflow-hidden rounded-xl border border-[#D6CCBC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)]"
                >
                  <div role="listbox" className="py-1">
                    {PRESS_CATS.map((cat) => {
                      const isActive = pressCat === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setPressCat(cat); setPage(1);
                            setMobileCatOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                            isActive
                              ? "bg-[#1F4B43] text-white"
                              : "text-[#1F2623] hover:bg-[#F7F2E8]"
                          }`}
                          style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: isActive ? 600 : 500 }}
                        >
                          <span>{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C0B8A8]" />
            <input
              type="text"
              value={pressSearch}
              onChange={(e) => { setPressSearch(e.target.value); setPage(1); }} aria-label="언론보도 검색"
              placeholder="검색..."
              className="w-full pl-9 pr-4 py-2.5 bg-transparent border-b border-[#D6CCBC] text-sm focus:outline-none focus:border-[#1F4B43] transition-colors placeholder:text-[#C0B8A8]"
            />
          </div>
        </div>
      </div>

      <PublicPostFeedback query={query} emptyMessage="조건에 맞는 보도가 없습니다." />

      {/* 2-column horizontal card grid */}
      {filtered.length > 0 && (
      <Anim revealOnMount key={`${pressCat}-${pressSearch}`} className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
        {filtered.map((a) => (
          <motion.div key={a.id} variants={fadeUp}>
            {(() => {
              const isVideo = a.kind === "video" && !!a.videoId;
              const cardTitle = a.title;
              const cardSource = a.source || a.category;
              return (
                <Link to={`/community/press/${a.id}`} className="group flex gap-5">
              {/* Image */}
              <div className="w-[42%] shrink-0 rounded-lg overflow-hidden aspect-[4/3]">
                {isVideo ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${a.videoId}?autoplay=1&mute=1&loop=1&playlist=${a.videoId}&controls=0&modestbranding=1&rel=0&playsinline=1`}
                    title={cardTitle}
                    allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" tabIndex={-1}
                    className="pointer-events-none h-full w-full border-0"
                  />
                ) : postImage(a) && (
                  <ImageWithFallback src={postImage(a)} alt={cardTitle} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                )}
              </div>
              {/* Text content */}
              <div className="flex-1 flex flex-col justify-between py-0.5">
                <div>
                  <span className="text-[12px] text-[#7A8584] mb-2 block" style={{ fontWeight: 500 }}>
                    {cardSource}
                  </span>
                  <h4 className="text-[#1F2623] text-[15px] leading-snug mb-2 group-hover:text-[#1F4B43] transition-colors line-clamp-2" style={{ fontWeight: 700 }}>
                    {cardTitle}
                  </h4>
                  <p className="text-[#8C8C8C] text-[13px] leading-relaxed line-clamp-2">
                    {isSenior ? a.summarySenior || a.summaryNormal : a.summaryNormal}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[12px] text-[#ABABAB]">
                  <span>{postDate(a)}</span>
                  <PostViews count={a.viewCount} />
                  <span className="flex items-center gap-1 text-[#7A8584] group-hover:text-[#1F4B43] transition-colors" style={{ fontWeight: 500 }}>
                    {isVideo ? "영상 보기" : "이야기 보기"} <ArrowRight size={12} />
                  </span>
                </div>
              </div>
                </Link>
              );
            })()}
          </motion.div>
        ))}
      </Anim>
      )}
      <PublicPostPagination page={page} pages={query.meta?.totalPages} onChange={setPage} />
    </div>
  );
}

/* ─── 건강활동 및 모임 탭 (현대적·인터랙티브) ─── */
function HealthTab({ isSenior }: { isSenior: boolean }) {
  const [activeCat, setActiveCat] = useState("전체");
  const CATS = ["전체", ...POST_CATEGORIES.events];
  const [page, setPage] = useState(1);
  const query = usePublicPosts("events", { page, category: activeCat === "전체" ? undefined : activeCat });
  const filtered = query.items;
  const featured = page === 1 ? filtered[0] : undefined;

  return (
    <div>
      {/* Featured card */}
      {featured && <Link to={`/community/health/${featured.id}`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative rounded-2xl overflow-hidden mb-10 cursor-pointer group"
        >
          <div className="relative h-64 md:h-80 overflow-hidden">
            {featured.kind === "video" && featured.videoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${featured.videoId}?autoplay=1&mute=1&loop=1&playlist=${featured.videoId}&controls=0&modestbranding=1&rel=0&playsinline=1`}
                title={featured.title}
                allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" tabIndex={-1}
                className="pointer-events-none h-full w-full scale-125 border-0"
              />
            ) : postImage(featured) && (
              <ImageWithFallback src={postImage(featured)} alt={featured.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
              <span className="inline-block px-3 py-1 rounded-md bg-white/20 backdrop-blur-sm text-white text-xs mb-3" style={{ fontWeight: 600 }}>
                {featured.category}
              </span>
              <h3 className="text-white text-xl md:text-2xl mb-2" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700 }}>
                {featured.title}
              </h3>
              <p className="text-white/70 text-sm line-clamp-2 max-w-lg">{isSenior ? featured.summarySenior || featured.summaryNormal : featured.summaryNormal}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-white/50">
                <span className="flex items-center gap-1"><Clock size={12} />{postDate(featured)}</span>
                <PostViews count={featured.viewCount} />
              </div>
            </div>
          </div>
        </motion.div>
      </Link>}

      {/* Category filter */}
      <div className="mb-8">
        <div className="hidden md:flex flex-wrap items-center gap-2">
          {CATS.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCat(cat); setPage(1); }}
              className={`px-4 py-2 rounded-full text-sm cursor-pointer transition-all ${
                activeCat === cat
                  ? "bg-[#1F4B43] text-white shadow-md"
                  : "bg-white text-[#666] border border-[#E5E5E5] hover:border-[#1F4B43]/30"
              }`}
              style={{ fontWeight: activeCat === cat ? 600 : 400 }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="md:hidden flex items-center pb-4 border-b border-[#E5E0D8]">
          <div className="flex items-center flex-nowrap overflow-x-auto overflow-y-hidden scrollbar-hide">
            {CATS.map((cat, idx) => (
              <div key={cat} className="flex items-center shrink-0">
                {idx > 0 && (
                  <div className="w-px h-3.5 bg-[#D6CCBC]/50 mx-0.5 shrink-0" />
                )}
                <button
                  onClick={() => { setActiveCat(cat); setPage(1); }}
                  className="relative px-3 py-2 cursor-pointer shrink-0"
                >
                  <span
                    className={`whitespace-nowrap text-xs tracking-wide transition-colors duration-300 ${
                      activeCat === cat ? "text-[#1F2623]" : "text-[#9A9E9D]"
                    }`}
                    style={{
                      fontFamily: "'Noto Serif KR', serif",
                      fontWeight: activeCat === cat ? 700 : 400,
                    }}
                  >
                    {cat}
                  </span>
                  {activeCat === cat && (
                    <motion.div
                      layoutId="healthCategoryUnderlineMobile"
                      className="absolute bottom-0.5 left-3 right-3 h-[1.5px] bg-[#1F4B43]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <PublicPostFeedback query={query} />
      {/* Grid */}
      {filtered.length > 0 && (
      <Anim revealOnMount key={activeCat} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((post) => (
          <motion.div key={post.id} variants={fadeUp}>
            <Link to={`/community/health/${post.id}`} className="group block rounded-2xl overflow-hidden bg-white border border-[#E5E5E5] hover:shadow-lg hover:border-[#1F4B43]/20 transition-all">
              <div className="relative h-44 overflow-hidden">
                {post.kind === "video" && post.videoId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${post.videoId}?autoplay=1&mute=1&loop=1&playlist=${post.videoId}&controls=0&modestbranding=1&rel=0&playsinline=1`}
                    title={post.title}
                    allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" tabIndex={-1}
                    className="pointer-events-none h-full w-full scale-125 border-0"
                  />
                ) : postImage(post) && (
                  <ImageWithFallback src={postImage(post)} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/90 text-xs text-[#1F4B43]" style={{ fontWeight: 600 }}>
                  {post.category}
                </span>

              </div>
              <div className="p-5">
                <h3 className="text-[#1F2623] mb-2 group-hover:text-[#1F4B43] transition-colors" style={{ fontWeight: 700 }}>
                  {post.title}
                </h3>
                <p className="text-sm text-[#777] leading-relaxed line-clamp-2 mb-4">{isSenior ? post.summarySenior || post.summaryNormal : post.summaryNormal}</p>
                <div className="flex items-center gap-4 text-xs text-[#BBB]">
                  <span className="flex items-center gap-1"><Clock size={12} />{postDate(post)}</span>
                  <PostViews count={post.viewCount} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </Anim>
      )}
      <PublicPostPagination page={page} pages={query.meta?.totalPages} onChange={setPage} />
    </div>
  );
}

/* ─── 조합 탭 (신문 스타일) ─── */
function CoopTab({ isSenior }: { isSenior: boolean }) {
  const featured = COOP_ARTICLES.find((a) => a.featured)!;
  const rest = COOP_ARTICLES.filter((a) => !a.featured);

  return (
    <div>
      {/* Masthead */}
      <div className="text-center border-b-[3px] border-[#1F2623] pb-4 mb-0">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="flex-1 h-px bg-[#1F2623]" />
          <p className="text-xs text-[#7A8584] tracking-widest" style={{ fontFamily: "'Noto Serif KR', serif" }}>
            조합 소식지
          </p>
          <div className="flex-1 h-px bg-[#1F2623]" />
        </div>
        <h2 className="text-[#1F2623] text-2xl md:text-3xl tracking-tight" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 900 }}>
          우리 조합 이야기
        </h2>
        <p className="text-xs text-[#999] mt-1" style={{ fontFamily: "'Noto Serif KR', serif" }}>
          조합원과 함께 만들어가는 소식
        </p>
      </div>
      <div className="h-px bg-[#1F2623]/20" />

      {/* Featured column article with image */}
      <Link to={`/community/coop/${featured.id}`} className="block py-8 border-b border-[#D6CCBC] group cursor-pointer">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={14} className="text-[#1F4B43]" />
          <span className="text-xs text-[#1F4B43] tracking-wider uppercase" style={{ fontWeight: 700 }}>{featured.column}</span>
        </div>
        {/* Featured image */}
        <div className="relative rounded-xl overflow-hidden mb-5 h-56 md:h-72">
          <ImageWithFallback src={featured.image} alt={featured.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </div>
        <h3 className="text-[#1F2623] text-xl md:text-2xl mb-4 leading-snug group-hover:text-[#1F4B43] transition-colors" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 800 }}>
          {featured.title}
        </h3>
        {/* Drop cap style */}
        <div className="text-[#4A5553] leading-[1.9] text-sm md:text-base" style={{ fontFamily: "'Noto Serif KR', serif" }}>
          <span className="float-left text-5xl text-[#1F4B43] mr-3 mt-1 leading-none" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 900 }}>
            {featured.excerpt.charAt(0)}
          </span>
          {featured.excerpt.slice(1)}
        </div>
        <div className="flex items-center gap-3 mt-5 text-xs text-[#999]">
          <span style={{ fontWeight: 600 }}>{featured.author}</span>
          <span className="w-px h-3 bg-[#DDD]" />
          <span>{featured.date}</span>
        </div>
      </Link>

      {/* Other articles with images */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        {rest.map((a, i) => (
          <Link
            key={a.id}
            to={`/community/coop/${a.id}`}
            className={`block py-6 cursor-pointer group ${
              i % 2 === 0 ? "md:border-r md:border-[#D6CCBC] md:pr-6" : "md:pl-6"
            } ${i < rest.length - 2 ? "border-b border-[#EAE1D3]" : ""} ${i === rest.length - 2 ? "border-b border-[#EAE1D3] md:border-b-0" : ""}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] text-[#7A8584] tracking-wider uppercase" style={{ fontWeight: 600 }}>{a.column}</span>
            </div>
            {/* Thumbnail image */}
            <div className="relative rounded-lg overflow-hidden mb-3 h-36">
              <ImageWithFallback src={a.image} alt={a.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <h4 className="text-[#1F2623] mb-2 leading-snug group-hover:text-[#1F4B43] transition-colors" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700 }}>
              {a.title}
            </h4>
            <p className="text-[#666] text-xs leading-relaxed line-clamp-3 mb-3" style={{ fontFamily: "'Noto Serif KR', serif" }}>
              {a.excerpt}
            </p>
            <div className="flex items-center gap-2 text-[10px] text-[#999]">
              <span style={{ fontWeight: 600 }}>{a.author}</span>
              <span className="w-px h-2.5 bg-[#DDD]" />
              <span>{a.date}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ─── 오늘의 하루 탭 (신문 스타일, 일기/에세이) ─── */
function DailyTab({ isSenior }: { isSenior: boolean }) {
  return (
    <div>
      {/* Masthead */}
      <div className="text-center border-b-[3px] border-[#1F2623] pb-4 mb-0">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="flex-1 h-px bg-[#1F2623]" />
          <p className="text-xs text-[#7A8584] tracking-widest" style={{ fontFamily: "'Noto Serif KR', serif" }}>
            조합원이 전하는 일상
          </p>
          <div className="flex-1 h-px bg-[#1F2623]" />
        </div>
        <h2 className="text-[#1F2623] text-2xl md:text-3xl tracking-tight" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 900 }}>
          조합원 이야기
        </h2>
        <p className="text-xs text-[#999] mt-1" style={{ fontFamily: "'Noto Serif KR', serif" }}>
          강원 산골마을에서 보내온 소소한 이야기
        </p>
      </div>
      <div className="h-px bg-[#1F2623]/20 mb-8" />

      {/* Diary entries */}
      <div className="space-y-0">
        {DAILY_ENTRIES.map((entry, i) => {
          const mood = MOOD_MAP[entry.mood] || { emoji: "📝", color: "#999" };
          const isEven = i % 2 === 0;
          return (
            <Link key={entry.id} to={`/community/daily/${entry.id}`} className={`block py-8 ${i < DAILY_ENTRIES.length - 1 ? "border-b border-[#EAE1D3]" : ""} cursor-pointer group`}>
              {/* Date & location header — newspaper dateline style */}
              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs tracking-wider text-[#7A8584] uppercase" style={{ fontWeight: 600 }}>
                  {entry.date}
                </span>
                <span className="w-px h-3 bg-[#D6CCBC]" />
                <span className="flex items-center gap-1 text-xs text-[#7A8584]">
                  <MapPin size={10} />
                  {entry.location}
                </span>
                <span className="w-px h-3 bg-[#D6CCBC]" />
                <span className="text-xs" style={{ color: mood.color, fontWeight: 600 }}>
                  {mood.emoji} {entry.mood}
                </span>
              </div>

              {/* Title */}
              <h3 className="text-[#1F2623] text-lg md:text-xl mb-4 leading-snug group-hover:text-[#1F4B43] transition-colors" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700 }}>
                {entry.title}
              </h3>

              {/* Image + Content layout — alternating sides */}
              <div className={`flex flex-col ${isEven ? "md:flex-row" : "md:flex-row-reverse"} gap-5`}>
                {/* Image */}
                <div className="w-full md:w-2/5 shrink-0">
                  <div className="relative rounded-lg overflow-hidden h-48 md:h-52">
                    <ImageWithFallback src={entry.image} alt={entry.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                </div>
                {/* Content with drop cap */}
                <div className="flex-1">
                  <div className="text-[#4A5553] text-sm leading-[1.95]" style={{ fontFamily: "'Noto Serif KR', serif" }}>
                    <span className="float-left text-4xl text-[#1F4B43] mr-2.5 mt-0.5 leading-none" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 800 }}>
                      {entry.content.charAt(0)}
                    </span>
                    {entry.content.slice(1)}
                  </div>

                  {/* Author */}
                  <div className="flex items-center gap-2 mt-4 text-xs text-[#999]">
                    <span className="w-5 h-px bg-[#D6CCBC]" />
                    <span style={{ fontWeight: 600, fontFamily: "'Noto Serif KR', serif" }}>{entry.author}</span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════ */
export function CommunityPage() {
  const { isSenior } = useSeniorMode();
  const location = useLocation();
  const tabRef = useRef<HTMLDivElement>(null);

  // Derive initial tab from URL path
  const getTabFromPath = (pathname: string): TabKey => {
    if (pathname.includes("/notices")) return "notices";
    if (pathname.includes("/community/press")) return "press";
    if (pathname.includes("/community/daily")) return "daily";
    if (pathname.includes("/community/resources")) return "coop";
    // default /community -> health
    if (pathname === "/community" || pathname.endsWith("/community")) return "health";
    return "notices";
  };

  const [activeTab, setActiveTab] = useState<TabKey>(() => getTabFromPath(location.pathname));

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const activeTabData = TABS.find((t) => t.key === activeTab)!;

  const TAB_TITLES: Record<TabKey, { title: string; subtitle: string }> = {
    notices: { title: "공지사항", subtitle: "조합의 주요 안내와 소식을 전합니다" },
    press: { title: "언론보도", subtitle: "외부 언론에 소개된 우리 조합 이야기" },
    health: { title: "건강활동 및 모임", subtitle: "함께 걷고, 배우고, 건강을 나누는 조합 커뮤니티" },
    coop: { title: "지금 우리조합은", subtitle: "조합의 운영 현황과 조합원 이야기" },
    daily: { title: "조합원 이야기", subtitle: "강원 산골마을 조합원들의 일상 이야기" },
  };

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
  };

  return (
    <div className="contents">
      {/* Hero */}
      <section className="bg-[#1F4B43] py-16 md:py-24 pb-28 md:pb-32" style={{ padding: undefined }}>
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6">
          
          <h1 className="text-white text-[28px] md:text-[36px] mb-3 text-center" style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700 }}>
            {TAB_TITLES[activeTab].title}
          </h1>
          <p className="text-white/50 text-center">{TAB_TITLES[activeTab].subtitle}</p>
        </div>
      </section>

      {/* Floating Tab Navigation — overlapping both sections */}
      <div
        className="relative z-10 -mt-12 mb-0"
        style={{
          background: "linear-gradient(to bottom, transparent 3rem, #FAF9F6 3rem)",
        }}
      >
        <div className="max-w-[900px] mx-auto px-5 sm:px-6">
          {/* Editorial newspaper-style navigation */}
          <nav className="rounded-2xl shadow-[0_2px_20px_rgba(0,0,0,0.06)] px-3 sm:px-6 py-3 sm:py-4 bg-[#f9f8f5]">
            {/* Desktop: horizontal editorial layout */}
            <div className="hidden md:flex items-center justify-center">
              {TABS.map((t, idx) => {
                const isActive = activeTab === t.key;
                return (
                  <div key={t.key} className="flex items-center">
                    {idx > 0 && (
                      <div className="w-px h-5 bg-[#D6CCBC]/60 mx-1" />
                    )}
                    <button
                      onClick={() => handleTabChange(t.key)}
                      className="relative px-5 py-2.5 cursor-pointer group"
                    >
                      <span
                        className={`relative z-10 text-sm tracking-wide transition-colors duration-300 ${ isActive ? "text-[#1F2623]" : "text-[#9A9E9D] hover:text-[#1F4B43]" } text-[#57736c]`}
                        style={{
                          fontFamily: "'Noto Serif KR', serif",
                          fontWeight: isActive ? 700 : 400,
                        }}
                      >
                        {t.label}
                      </span>
                      {/* Animated underline */}
                      {isActive && (
                        <motion.div
                          layoutId="editorialUnderline"
                          className="absolute bottom-0.5 left-5 right-5 h-[2px] bg-[#1F4B43]"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      {/* Hover underline (non-active) */}
                      {!isActive && (
                        <span className="absolute bottom-0.5 left-1/2 right-1/2 h-[1px] bg-[#1F4B43]/30 group-hover:left-5 group-hover:right-5 transition-all duration-300" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Mobile: single-line scroll layout */}
            <div
              className="flex md:hidden items-center flex-nowrap overflow-x-auto overflow-y-hidden scrollbar-hide"
              ref={tabRef}
            >
              {TABS.map((t, idx) => {
                const isActive = activeTab === t.key;
                return (
                  <div key={t.key} className="flex items-center shrink-0">
                    {idx > 0 && (
                      <div className="w-px h-3.5 bg-[#D6CCBC]/50 mx-0.5 shrink-0" />
                    )}
                    <button
                      onClick={() => handleTabChange(t.key)}
                      className="relative px-3 py-2 cursor-pointer shrink-0"
                    >
                      <span
                        className={`whitespace-nowrap text-xs tracking-wide transition-colors duration-300 ${
                          isActive
                            ? "text-[#1F2623]"
                            : "text-[#9A9E9D]"
                        }`}
                        style={{
                          fontFamily: "'Noto Serif KR', serif",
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
                    </button>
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
          activeTab === "coop" || activeTab === "daily"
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
              {activeTab === "notices" && <NoticesTab isSenior={isSenior} />}
              {activeTab === "press" && <PressTab isSenior={isSenior} />}
              {activeTab === "health" && <HealthTab isSenior={isSenior} />}
              {activeTab === "coop" && <CoopTab isSenior={isSenior} />}
              {activeTab === "daily" && <DailyTab isSenior={isSenior} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
