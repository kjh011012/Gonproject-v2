import { useState, useEffect } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { useSeniorMode } from "../components/SeniorModeContext";
import { useIsPageVisible } from "../components/layouts/PublicLayout";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { DesktopQuickLinks } from "../components/QuickLinksNav";
import { QuickMenuSection } from "../components/QuickMenuSection";
import { OfficeDirections } from "../components/OfficeDirections";
import { FoundingMeetingPopup } from "../components/FoundingMeetingPopup";
import { HomeStoryCarousel } from "../components/HomeStoryCarousel";
import { HomePressCarousel } from "../components/HomePressCarousel";
import { postDate } from "../lib/api/posts";
import { PublicPostFeedback, usePublicPosts } from "../hooks/public/usePosts";
import { HOME_QUICK_MENU_ITEMS } from "../data/homeQuickMenu";
import mainHero1 from "../../assets/main_hero1.jpg";
import mainHero3 from "../../assets/main_hero3.jpg";
import cooperativeGuideImage from "../../assets/home-guide-cooperative.webp";
import servicesGuideImage from "../../assets/home-guide-services.webp";
import membershipGuideImage from "../../assets/home-guide-membership.webp";
import "./Home.css";

/* ─── Images ─── */
const IMG = {
  hero1: mainHero1,
  hero2:
    "https://images.unsplash.com/photo-1758691461990-03b49d969495?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkb2N0b3IlMjBwYXRpZW50JTIwY29uc3VsdGF0aW9uJTIwdHJ1c3QlMjBjYXJpbmd8ZW58MXx8fHwxNzcyOTQ3MjA1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  hero3: mainHero3,
  village:
    "https://images.unsplash.com/photo-1765510103179-0c2f628d2ff2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBydXJhbCUyMHZpbGxhZ2UlMjBtb3VudGFpbiUyMGNvbW11bml0eSUyMGdhdGhlcmluZyUyMHdhcm18ZW58MXx8fHwxNzcyODk0Mzk0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  elderly:
    "https://images.unsplash.com/photo-1552666146-a8b42692780a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZW5pb3IlMjBlbGRlcmx5JTIwd2Fsa2luZyUyMHBhcmslMjBzdW5yaXNlJTIwcGVhY2VmdWx8ZW58MXx8fHwxNzcyODk0Mzk1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  caregiver:
    "https://images.unsplash.com/photo-1765896387387-0538bc9f997e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxudXJzZSUyMGNhcmVnaXZlciUyMGVsZGVybHklMjBob21lJTIwY2FyZSUyMGdlbnRsZXxlbnwxfHx8fDE3NzI4OTQzOTZ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  volunteer:
    "https://images.unsplash.com/photo-1733388972592-ec1da2ddc432?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2b2x1bnRlZXIlMjBjb21tdW5pdHklMjBnYXJkZW4lMjB0ZWFtd29yayUyMG5hdHVyZXxlbnwxfHx8fDE3NzI4OTQzOTd8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  donate:
    "https://images.unsplash.com/photo-1697665387559-253e7a645e96?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkb25hdGlvbiUyMGNoYXJpdHklMjBoYW5kcyUyMGhlYXJ0JTIwd2FybSUyMGxpZ2h0fGVufDF8fHx8MTc3Mjg5NDQwMHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  clinic:
    "https://images.unsplash.com/photo-1758691463333-c79215e8bc3b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdGV0aG9zY29wZSUyMGRvY3RvciUyMHBhdGllbnQlMjB0cnVzdCUyMGNvbnN1bHRhdGlvbnxlbnwxfHx8fDE3NzI4OTQ0MDF8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
  team: "https://images.unsplash.com/photo-1653508311277-1ecf6ee52c5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwdGVhbSUyMHByb2Zlc3Npb25hbCUyMGhvc3BpdGFsJTIwZ3JvdXB8ZW58MXx8fHwxNzcyOTQ3MjA3fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
};

/* ─── Helpers ─── */
const QUICK_MENU_REVEAL_START = 88;
const QUICK_MENU_REVEAL_DISTANCE = 140;
const HOME_SECTION_BACKGROUND = "bg-white bg-[linear-gradient(155deg,#FFFFFF_28%,#F6F8FA_62%,#FFFFFF_93%)]";
const HOME_SECTION_CONTAINER = "mx-auto w-full max-w-[1180px] px-5 sm:px-6 md:w-[calc(100%-19rem)] md:px-0 xl:w-[calc(100%-23rem)]";

const HOME_CARD_TRACK = "gap-5 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:pb-4 md:grid";
const HOME_CARD_SLIDE = "min-w-0 max-md:shrink-0 max-md:basis-[86%] max-md:snap-start";

const HOME_GUIDE_LINKS = [
  { to: "/about", title: "조합 소개", image: cooperativeGuideImage },
  { to: "/services", title: "사업소 안내", image: servicesGuideImage },
  { to: "/join", title: "조합원 가입", image: membershipGuideImage },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/* ─── Hero slides ─── */
const HERO_SLIDES = [
  {
    image: IMG.hero3,
    badge: "",
    title: "조합원과 함께하는\n매달 건강특강,\n활력과 돌봄의 공동체",
    sub: "(가칭)G온돌봄 의료복지사회적협동조합은 조합원 정기모임과 건강특강으로 예방·관리·돌봄을 함께 실천하며, 일상 속 건강 활력을 높여갑니다.",
    seniorTitle: "매달 건강모임으로\n함께 배우고\n함께 건강해져요",
    seniorSub:
      "조합원 정기모임에서 건강특강을 듣고 몸과 마음을 함께 돌봐요. 이웃과 함께 더 활기찬 일상을 만들어갑니다.",
  },
  {
    image: IMG.hero1,
    badge: "",
    title: "함께 돌보고\n함께 건강해지는\n농산어촌 건강 공동체",
    sub: "의료, 돌봄, 건강활동이 이어지는 지역 기반 협동조합. 주민이 주인이 되어 만드는 비영리 건강 공동체입니다.",
    seniorTitle: "우리 동네에서\n건강하게\n살 수 있어요",
    seniorSub:
      "아프면 의사 선생님이 찾아오고, 간호사 선생님이 집에서 돌봐드려요. 동네 주민들이 함께 만든 건강 모임이에요.",
  },
  {
    image: IMG.hero2,
    badge: "찾아가는 의료 서비스",
    title: "어디서든\n건강할 권리를\n지켜드립니다",
    sub: "거동이 어려워도, 병원이 멀어도 의료진이 직접 찾아갑니다. (가칭)G온돌봄 의료복지사회적협동조합이 함께합니다.",
    seniorTitle: "병원에 못 가셔도\n의사 선생님이\n집으로 와요",
    seniorSub:
      "걸어서 병원에 가기 힘드셔도 걱정 마세요. 의사 선생님과 간호사 선생님이 직접 댁으로 찾아갑니다.",
  },
];

const HERO_TITLE_ACCENTS = [
  { words: ["건강특강", "활력", "돌봄"], color: "#F0C27B" },
  { words: ["함께", "건강"], color: "#8FD6C6" },
  { words: ["건강할 권리"], color: "#9ED6FF" },
];

function highlightTitleLine(line: string, slideIndex: number) {
  const accent = HERO_TITLE_ACCENTS[slideIndex];
  if (!accent) return line;
  const escapedWords = accent.words.map((word) =>
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const pattern = new RegExp(`(${escapedWords.join("|")})`, "g");
  const chunks = line.split(pattern);

  return chunks.map((chunk, idx) =>
    accent.words.includes(chunk) ? (
      <span key={`${chunk}-${idx}`} style={{ color: accent.color }}>
        {chunk}
      </span>
    ) : (
      <span key={`${chunk}-${idx}`}>{chunk}</span>
    ),
  );
}

export function HomePage() {
  const { isSenior } = useSeniorMode();
  const isPageVisible = useIsPageVisible();
  const reduceMotion = useReducedMotion();
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroScrollY, setHeroScrollY] = useState(0);
  useEffect(() => {
    let frameId = 0;

    const syncScrollPosition = () => {
      frameId = 0;
      setHeroScrollY(window.scrollY);
    };

    const onScroll = () => {
      if (frameId !== 0) return;
      frameId = window.requestAnimationFrame(syncScrollPosition);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frameId !== 0) cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIdx((current) => (current + 1) % HERO_SLIDES.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const heroSlide = HERO_SLIDES[heroIdx];
  const heroSubtitle =
    isSenior ? heroSlide.seniorSub : heroSlide.sub;
  const homeNotices = usePublicPosts("notices", { pageSize: 4 });
  const revealCard = (index: number) => ({
    initial: reduceMotion ? false as const : { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : index * 0.075, ease: "easeOut" as const },
  });
  const quickMenuRevealProgress = clamp(
    (heroScrollY - QUICK_MENU_REVEAL_START) /
      QUICK_MENU_REVEAL_DISTANCE,
    0,
    1,
  );
  const heroBottomInfoOpacity = clamp(
    1 - quickMenuRevealProgress * 1.2,
    0,
    1,
  );

  return (
    <div className="bg-[#F5F2EA]">
      <FoundingMeetingPopup />
      <DesktopQuickLinks isSenior={isSenior} reduceMotion={reduceMotion} />
      {/* ═══ HERO — quick menu sits at the bottom edge above the next section ═══ */}
      <section className="relative min-h-[100dvh]">
        <div className="absolute inset-0 overflow-hidden">
          {HERO_SLIDES.map((slide, i) => (
            <div
              key={i}
              className="absolute inset-0 transition-opacity duration-700"
              style={{
                opacity: heroIdx === i ? 1 : 0,
              }}
            >
              <ImageWithFallback
                src={slide.image}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1F1C]/46 via-[#1F4B43]/26 to-[#1F4B43]/7" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1F1C]/32 via-[#0D1F1C]/8 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0F1E1B]/36 to-transparent" />
        </div>

        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1360px] flex-col px-5 pt-28 sm:px-6">
          <div className="grid flex-1 grid-cols-1 items-center gap-10 pb-28 md:pb-32 lg:grid-cols-[minmax(0,760px)_1fr]">
            <div className="max-w-3xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={heroIdx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.45 }}
                >
                  {heroSlide.badge ? (
                    <span
                      className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm text-white/90 backdrop-blur-sm"
                      style={{ fontWeight: 500 }}
                    >
                      <span className="h-2 w-2 rounded-full bg-[#6E958B] animate-pulse" />
                      {heroSlide.badge}
                    </span>
                  ) : null}

                  <h1
                    className={`mb-5 text-white ${isSenior ? "text-[32px] md:text-[40px] lg:text-[46px]" : "text-[28px] md:text-[38px] lg:text-[48px]"}`}
                    style={{
                      fontWeight: 700,
                      lineHeight: 1.24,
                      letterSpacing: "-0.02em",
                      maxWidth: "48rem",
                    }}
                  >
                    {(isSenior ? heroSlide.seniorTitle : heroSlide.title)
                      .split("\n")
                      .map((line, lineIdx) => (
                        <span key={`${heroIdx}-${lineIdx}`} className="block">
                          {highlightTitleLine(line, heroIdx)}
                        </span>
                      ))}
                  </h1>

                  <p
                    className={`max-w-2xl text-white/76 transition-opacity duration-300 ${isSenior ? "text-[18px] md:text-[20px]" : "text-base md:text-lg"}`}
                  >
                    {heroSubtitle}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-8 overflow-hidden">
                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/about"
                    className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm text-[#1F4B43] transition-all hover:bg-[#F7F2E8]"
                    style={{ fontWeight: 600 }}
                  >
                    조합 소개
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                  <Link
                    to="/join"
                    className="rounded-full bg-[#C87C5A] px-6 py-3.5 text-sm text-white transition-colors hover:bg-[#B56E4E]"
                    style={{ fontWeight: 600 }}
                  >
                    조합원 가입
                  </Link>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  {HERO_SLIDES.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setHeroIdx(i)}
                      className="relative cursor-pointer"
                      aria-label={`${i + 1}번 히어로 보기`}
                    >
                      <div
                        className={`h-1 rounded-full transition-all duration-300 ${heroIdx === i ? "w-8 bg-white" : "w-4 bg-white/30"}`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs text-white/45">
                    {String(heroIdx + 1).padStart(2, "0")} /{" "}
                    {String(HERO_SLIDES.length).padStart(
                      2,
                      "0",
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            className="absolute inset-x-5 bottom-5 transition-all duration-300 sm:inset-x-6 md:bottom-6"
            style={{
              opacity: heroBottomInfoOpacity,
              visibility:
                heroBottomInfoOpacity > 0.02
                  ? "visible"
                  : "hidden",
              transform: `translateY(${quickMenuRevealProgress * 16}px)`,
            }}
          >
            <div className="flex items-center justify-center gap-1 text-white/55">
              <span
                className="text-[11px]"
                style={{ letterSpacing: "0.16em", fontWeight: 600 }}
              >
                하단으로 스크롤
              </span>
              <ChevronDown size={16} className="animate-bounce" />
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 hidden translate-y-1/2 md:block">
          <div className="mx-auto max-w-[1180px] px-5 sm:px-6">
            <div
              className="transition-all duration-300"
              style={{
                opacity: quickMenuRevealProgress,
                transform: `translateY(${(1 - quickMenuRevealProgress) * 16}px)`,
                visibility:
                  quickMenuRevealProgress > 0.01
                    ? "visible"
                    : "hidden",
                pointerEvents:
                  quickMenuRevealProgress > 0.15
                    ? "auto"
                    : "none",
              }}
            >
              <QuickMenuSection
                items={HOME_QUICK_MENU_ITEMS.map((item) => ({
                  ...item,
                  href: item.fallbackHref && !isPageVisible(item.href) ? item.fallbackHref : item.href,
                }))}
                isSenior={isSenior}
              />
            </div>
          </div>
        </div>
      </section>

      <section className={`border-y border-[#EDF0F2] lg:min-h-[540px] ${HOME_SECTION_BACKGROUND}`}>
        <div className={`${HOME_SECTION_CONTAINER} grid gap-10 py-14 md:pt-[120px] md:pb-[76px] lg:grid-cols-2 lg:gap-12 lg:pb-28`}>
          <section aria-labelledby="home-notices-title" className="min-w-0">
            <div className="mb-5 flex min-h-11 items-center justify-between gap-3">
              <h2 id="home-notices-title" className="text-2xl font-bold tracking-tight text-[#173D34] md:text-[32px]">공지사항</h2>
              <Link to="/notices" aria-label="공지사항 전체보기" className="shrink-0 text-sm font-medium text-[#315B4F] underline-offset-4 hover:underline">전체보기</Link>
            </div>
            <PublicPostFeedback query={homeNotices} />
            {homeNotices.items.length > 0 && (
              <ul className="divide-y divide-[#DCE5DC] border-y border-[#AFC0B4]">
                {homeNotices.items.map((post) => {
                  const date = postDate(post);
                  return (
                    <li key={post.id}>
                      <Link to={`/community/notices/${post.id}`} className="flex min-h-14 items-center gap-2.5 px-2 py-3 text-[#1F2623] transition-colors hover:bg-white/70 hover:text-[#1F4B43] sm:gap-3">
                        {post.isPinned && <span className="shrink-0 rounded-full bg-[#F5E7D4] px-2 py-1 text-xs font-semibold text-[#644220]">공지</span>}
                        <span className="min-w-0 flex-1 truncate font-semibold">{post.title}</span>
                        <time dateTime={date} className="shrink-0 text-xs tabular-nums text-[#5D6863]">{date}</time>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <HomePressCarousel reduceMotion={reduceMotion} />
        </div>
      </section>

      <section aria-labelledby="home-guide-title" className="border-b border-[#E1E9DE] bg-[#F1F5EF] bg-[linear-gradient(150deg,#F8F9F4_8%,#EAF1E9_100%)]">
        <div className={`${HOME_SECTION_CONTAINER} py-14 md:py-20`}>
          <h2 id="home-guide-title" className="mx-auto mb-8 max-w-[19ch] break-keep text-center text-[31px] font-bold leading-[1.18] tracking-[-0.045em] text-[#183C32] md:mb-11 md:text-[44px]">
            의료와 돌봄, 우리 마을에서 시작합니다
          </h2>
          <ul aria-label="조합 안내 카드" className={`${HOME_CARD_TRACK} md:grid-cols-1 lg:grid-cols-3 xl:gap-6`}>
            {HOME_GUIDE_LINKS.map(({ to, title, image }, index) => (
              <motion.li key={to} className={HOME_CARD_SLIDE} {...revealCard(index)}>
                <Link
                  to={to}
                  aria-label={title}
                  className="group relative isolate flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-[24px] border border-[#DCE6DD] shadow-[0_14px_24px_-21px_#315448] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#315B4F] lg:aspect-[4/5]"
                >
                  <div className="home-card-reflection absolute inset-0 overflow-hidden bg-[#E9EDE2]">
                    <img src={image} alt="" width={840} height={1050} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#101C17E0_0%,#101C1799_20%,#101C1738_42%,transparent_68%)]" />
                  <div className="relative flex items-center justify-between gap-2.5 bg-transparent p-4 text-white lg:gap-3 lg:p-5">
                    <h3 className="min-w-0 break-keep text-lg font-bold tracking-tight lg:text-2xl">{title}</h3>
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center lg:size-10">
                      <ArrowRight size={25} className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="조합 소식과 활동" className={HOME_SECTION_BACKGROUND}>
        <div className={`${HOME_SECTION_CONTAINER} grid gap-10 py-14 md:py-20 lg:grid-cols-2 lg:gap-12`}>
          <HomeStoryCarousel board="coop-stories" isSenior={isSenior} reduceMotion={reduceMotion} />
          <HomeStoryCarousel board="events" isSenior={isSenior} reduceMotion={reduceMotion} />
        </div>
      </section>

      <div className={`border-y border-[#EDF0F2] ${HOME_SECTION_BACKGROUND}`}>
        <div className={`${HOME_SECTION_CONTAINER} py-12 md:py-16`}>
          <OfficeDirections />
        </div>
      </div>

      {/* ═══ PARTNER LOGOS ═══ */}
      <section className="py-10 md:py-14 bg-[#F9F8F5] border-t border-[#E5E5E5]">
        <div className={`${HOME_SECTION_CONTAINER} text-center`}>
          <p
            className="text-xs text-[#999] mb-6 tracking-wide"
            style={{ fontWeight: 500 }}
          >
            함께하는 기관
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
            {[
              "보건복지부",
              "강원특별자치도",
              "원주시",
              "국민건강보험공단",
              "한국사회적기업진흥원",
            ].map((name) => (
              <span
                key={name}
                className="text-sm text-[#BBB]"
                style={{ fontWeight: 600 }}
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
