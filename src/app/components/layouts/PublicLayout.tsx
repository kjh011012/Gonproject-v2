import { useState, useEffect, useRef } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate, useOutletContext } from "react-router";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Menu, X, Phone, Mail, MapPin, Eye,
  ChevronDown, ChevronRight, Heart, LogIn,
  ArrowRight,
  Building2, Clock, Network, Users, Map,
  Megaphone, Newspaper, Activity,
  Stethoscope, Home as HomeIcon, BriefcaseMedical, FileHeart,
  HandHeart, Gift, UserPlus, MessageCircle,
} from "lucide-react";
import { useSeniorMode } from "../SeniorModeContext";
import { ScrollToTop } from "../ScrollToTop";
import { MobileBottomNav } from "../QuickLinksNav";
import { NavbarBrand } from "../NavbarBrand";
import { V, C } from "../shared";
import { managedPageGroup, normalizePagePath } from "../../data/pageVisibility";
import { usePageVisibilityQuery } from "../../hooks/public/usePublicQueries";

/* ─── Navigation Structure ─── */
const NAV_ITEMS = [
  {
    label: "(가칭)G온돌봄",
    path: "/about",
    desc: "지역에 뿌리내린 의료·돌봄 공동체를 소개합니다.",
    accent: "#1F4B43",
    children: [
      { label: "인사말", path: "/about/greeting", icon: MessageCircle, desc: "조합장 인사" },
      { label: "환자권리장전", path: "/about/rights", icon: FileHeart, desc: "환자 권리" },
      { label: "연혁", path: "/about/history", icon: Clock, desc: "발자취" },
      { label: "조직도", path: "/about/organization", icon: Network, desc: "운영 구조" },
      { label: "함께하는 사람들", path: "/about/people", icon: Users, desc: "우리 팀" },
      { label: "찾아오시는 길", path: "/about/directions", icon: Map, desc: "위치 안내" },
    ],
  },
  {
    label: "커뮤니티",
    path: "/community",
    desc: "조합의 소식과 건강한 일상을 함께 나눕니다.",
    accent: "#C87C5A",
    children: [
      { label: "공지사항", path: "/notices", icon: Megaphone, desc: "주요 안내" },
      { label: "언론보도", path: "/community/press", icon: Newspaper, desc: "보도자료" },
      { label: "소모임", path: "/community/groups", icon: Users, desc: "모임 참여 안내" },
      { label: "우리의 활동", path: "/community", icon: Activity, desc: "건강활동과 모임 기록" },
    ],
  },
  {
    label: "사업소 안내",
    path: "/services",
    desc: "의료와 돌봄 서비스를 안내합니다.",
    accent: "#6E958B",
    children: [
      { label: "OO의원", path: "/services/clinic", icon: Stethoscope, desc: "1차 의료" },
      { label: "OO재택의료센터", path: "/services/homecare", icon: HomeIcon, desc: "방문진료" },
      { label: "OO가정간호센터", path: "/services/nursing", icon: BriefcaseMedical, desc: "가정간호" },
    ],
  },
  {
    label: "참여",
    path: "/volunteer",
    desc: "자원봉사와 후원으로 함께해 주세요.",
    accent: "#C87C5A",
    children: [
      { label: "자원봉사 안내", path: "/volunteer", icon: HandHeart, desc: "봉사 참여" },
      { label: "후원 안내 및 신청", path: "/donate", icon: Gift, desc: "후원하기" },
    ],
  },
  {
    label: "조합원",
    path: "/join/we-are",
    desc: "조합원이 되어 건강한 마을을 함께 만들어요.",
    accent: "#1F4B43",
    children: [
      { label: "우리는", path: "/join/we-are", icon: Building2, desc: "기존 소개 내용" },
      { label: "조합원 가입", path: "/join", icon: UserPlus, desc: "가입 신청" },
    ],
  },
];

const UTILITY_ITEMS = [
  { label: "오시는 길", path: "/about/directions" },
  { label: "문의", path: "/inquiries" },
];

const HIDDEN_NAV_LABELS = new Set(["조합원"]);
const DESKTOP_NAV_GRID = "lg:mx-auto lg:grid lg:max-w-[1584px] lg:grid-cols-[292px_minmax(0,1fr)_236px] lg:px-4 xl:grid-cols-[336px_minmax(0,1fr)_312px] xl:px-8";

type IsPageVisible = (path: string) => boolean;

export function useIsPageVisible() {
  return useOutletContext<IsPageVisible>();
}

export function PublicLayout({ previewContent }: { previewContent?: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";
  const { data: visiblePages, error: visibilityError } = usePageVisibilityQuery();
  const isPageVisible: IsPageVisible = (path) => !managedPageGroup(path)
    || (visiblePages?.some((visible) => visible === path) ?? false);
  const currentPath = normalizePagePath(location.pathname);
  const currentGroup = managedPageGroup(currentPath);
  let pageContent = <Outlet context={isPageVisible} />;
  if (currentGroup && !isPageVisible(currentPath)) {
    pageContent = visiblePages || visibilityError
      ? <Navigate to={currentGroup.parent} replace />
      : <p role="status" className="px-6 py-10 text-center">페이지 공개 상태 확인 중…</p>;
  }
  const visibleNavItems = NAV_ITEMS.filter((item) => !HIDDEN_NAV_LABELS.has(item.label))
    .map((item) => ({ ...item, children: item.children.filter((child) => isPageVisible(child.path)) }));
  const serviceUnits = visibleNavItems.find((item) => item.path === "/services")?.children
    .filter((child) => managedPageGroup(child.path)) ?? [];
  const desktopNavItems = [...visibleNavItems.map((item) => {
    if (item.path === "/about") {
      return {
        ...item,
        desc: "(가칭)G온돌봄 의료복지사회적협동조합은 횡성 주민이 함께 참여해 이웃에게 필요한 의료와 돌봄을 연결하고, 누구나 살던 곳에서 건강하게 지낼 수 있도록 돕는 협동조합입니다.",
        children: [{ label: "조합소개", path: "/about" }, ...item.children],
      };
    }
    if (item.path === "/community") {
      return { ...item, children: [...item.children, { label: "지금 우리조합은", path: "/community/resources" }] };
    }
    return item;
  }), {
    label: "조합원",
    path: "/join",
    desc: "가입과 출자금 증좌, 탈퇴와 환급 절차를 확인하고 신청할 수 있습니다.",
    children: [
      { label: "가입·증좌", path: "/join" },
      { label: "탈퇴·환급", path: "/join/withdraw" },
    ],
  }];

  const { isSenior, toggleSenior } = useSeniorMode();
  const reduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [desktopNavOpen, setDesktopNavOpen] = useState(false);
  const [desktopMenuGroup, setDesktopMenuGroup] = useState<string>();
  const desktopPrimaryNav = useRef<HTMLElement>(null);
  const desktopMenuPanel = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setDesktopNavOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!desktopNavOpen) return;
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const closeOnMobile = () => { if (!breakpoint.matches) setDesktopNavOpen(false); };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setDesktopNavOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (desktopMenuPanel.current?.contains(document.activeElement)) {
        desktopPrimaryNav.current?.querySelector<HTMLAnchorElement>(`[data-menu-group="${desktopMenuGroup}"]`)?.focus();
      }
      setDesktopNavOpen(false);
    };
    breakpoint.addEventListener("change", closeOnMobile);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      breakpoint.removeEventListener("change", closeOnMobile);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [desktopNavOpen, desktopMenuGroup]);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");
  const desktopItemActive = (item: (typeof desktopNavItems)[number]) =>
    isActive(item.path) || item.children.some((child) => isActive(child.path));
  const describedMenuGroup = desktopNavItems.find((item) => item.path === desktopMenuGroup)
    ?? desktopNavItems.find(desktopItemActive)
    ?? desktopNavItems[0];
  const transparent = isHome && !scrolled && !desktopNavOpen;

  return (
    <div onClickCapture={previewContent ? (event) => {
      if (event.target instanceof Element && event.target.closest("a, button")) {
        event.preventDefault();
        event.stopPropagation();
      }
    } : undefined} className={`min-h-screen flex flex-col ${isSenior ? "text-[20px] leading-[1.7]" : "text-base leading-[1.6]"}`}>
      <ScrollToTop />

      {/* ═══ HEADER ═══ */}
      <header
        ref={header}
        className="fixed top-0 left-0 right-0 z-50"
        onMouseLeave={() => {
          if (!desktopMenuPanel.current?.contains(document.activeElement)) setDesktopNavOpen(false);
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setDesktopNavOpen(false);
        }}
      >
        {/* Glass background layer */}
        <div
          className={`pointer-events-none absolute inset-0 transition-all duration-500 ${
            transparent
              ? "bg-gradient-to-b from-black/20 to-transparent"
              : desktopNavOpen ? "bg-white" : "bg-white/80 backdrop-blur-2xl shadow-[0_1px_3px_rgba(0,0,0,0.05),0_8px_24px_rgba(0,0,0,0.04)]"
          }`}
        />

        {/* Accent line at top */}
        <div className={`relative h-[2px] transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"}`}>
          <div className="h-full bg-gradient-to-r from-[#1F4B43] via-[#6E958B] to-[#C87C5A]" />
        </div>

        {/* Main navigation bar */}
        <div className="relative w-full px-4 sm:px-8 lg:px-0">
          <div className={`flex h-16 items-center justify-between lg:h-[68px] ${DESKTOP_NAV_GRID}`}>
            {/* Logo */}
            <Link
              to="/"
              aria-label="G온돌봄 홈페이지"
              className="hidden shrink-0 justify-self-start rounded-lg px-2 py-1 lg:inline-flex"
            >
              <NavbarBrand onDarkBackground={transparent} />
            </Link>

            <Link
              to="/"
              aria-label="G온돌봄 홈페이지"
              className="absolute top-1/2 left-1/2 z-20 inline-flex max-w-[calc(100%-112px)] -translate-x-1/2 -translate-y-1/2 rounded-md px-1.5 py-1 lg:hidden"
            >
              <NavbarBrand onDarkBackground={transparent} />
            </Link>

            {/* Desktop navigation */}
            <nav ref={desktopPrimaryNav} aria-label="주 메뉴" className="hidden h-full grid-cols-5 lg:grid">
              {desktopNavItems.map((item) => {
                const active = desktopItemActive(item);
                const highlighted = desktopNavOpen && describedMenuGroup.path === item.path;
                return <Link
                  key={item.path}
                  to={item.path}
                  data-menu-group={item.path}
                  aria-controls="desktop-site-menu"
                  onMouseEnter={() => {
                    setDesktopMenuGroup(item.path);
                    setDesktopNavOpen(true);
                  }}
                  onFocus={(event) => {
                    setDesktopMenuGroup(item.path);
                    if (event.currentTarget.matches(":focus-visible")) setDesktopNavOpen(true);
                  }}
                  onClick={() => setDesktopNavOpen(false)}
                  aria-current={currentPath === item.path ? "page" : undefined}
                  className={`grid place-items-center whitespace-nowrap px-1 text-center text-sm xl:text-[15px] ${
                    transparent ? "text-white/90 hover:text-white" : "text-[#20282b]"
                  } ${active || highlighted ? "font-bold" : "font-semibold"}`}
                >
                  {item.label}
                </Link>;
              })}
            </nav>

            {/* Desktop actions */}
            <div className="hidden items-center justify-end gap-1 lg:flex xl:gap-2">
              <button
                onClick={toggleSenior}
                className={`flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 rounded-full text-sm cursor-pointer transition-all xl:px-3.5 ${
                  isSenior
                    ? "bg-[#C87C5A] text-white"
                    : transparent
                      ? "text-white/80 hover:text-white hover:bg-white/10"
                      : "text-[#666] hover:text-[#1F4B43] hover:bg-[#F5F5F5]"
                }`}
                style={{ fontWeight: 500 }}
              >
                <Eye size={14} />
                <span className="sr-only xl:not-sr-only">{isSenior ? "어르신 모드 ON" : "어르신 모드"}</span>
              </button>
              <Link
                to="/join"
                className="group flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-full text-sm xl:px-5 bg-[#1F4B43] text-white hover:bg-[#163832] transition-all duration-300 shadow-sm hover:shadow-md"
                style={{ fontWeight: 600 }}
              >
                조합원 가입
                <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                to="/admin"
                aria-label="관리자 로그인"
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-colors ${
                  transparent ? "text-white/50 hover:text-white" : "text-[#AAA] hover:text-[#666]"
                }`}
                style={{ fontWeight: 500 }}
              >
                <LogIn size={12} />
              </Link>
            </div>

            {/* Mobile actions */}
            <div className="flex lg:hidden items-center justify-between w-full relative z-10">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                aria-label="홈으로"
                className={`grid size-10 place-items-center rounded-full transition-colors ${
                  transparent
                    ? "bg-white/12 text-white hover:bg-white/25"
                    : "bg-[#EFF4EF] text-[#1F4B43] hover:bg-[#E5EEE5]"
                }`}
              >
                <HomeIcon size={18} aria-hidden="true" />
              </Link>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
                aria-expanded={mobileOpen}
                className={`p-2 rounded-xl cursor-pointer transition-all ${
                  transparent
                    ? "text-white hover:bg-white/10"
                    : "text-[#333] hover:bg-[#F5F5F5]"
                }`}
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {desktopNavOpen && <motion.nav
          id="desktop-site-menu"
          ref={desktopMenuPanel}
          aria-label="전체 메뉴"
          initial={reduceMotion ? false : { height: 0 }}
          animate={{ height: "auto" }}
          transition={{ duration: reduceMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden overflow-hidden border-t border-[#e3ebe3] bg-white shadow-[0_14px_30px_rgba(22,45,36,0.13)] lg:block"
        >
          <div className="max-h-[calc(100dvh-71px)] overflow-y-auto">
            <div className={DESKTOP_NAV_GRID}>
              <div
                className="col-start-1 row-start-1 border-r border-[#e6ece5] py-7 pl-2 pr-8 xl:pr-12"
                aria-live="polite"
              >
                <strong className="mb-3 block text-[22px] font-bold leading-tight text-[#1F4B43]">
                  {describedMenuGroup.path === "/about" ? "(가칭)G온돌봄은?" : describedMenuGroup.label}
                </strong>
                <p className="max-w-[15rem] break-keep text-[15px] leading-[1.75] text-[#43574c]">
                  {describedMenuGroup.desc}
                </p>
              </div>
              <div className="col-start-2 row-start-1 grid grid-cols-5">
                {desktopNavItems.map((item) => {
                  const links = item.children.length ? item.children : [{ label: item.label, path: item.path }];
                  return <section
                    key={item.path}
                    onMouseEnter={() => setDesktopMenuGroup(item.path)}
                    onFocus={() => setDesktopMenuGroup(item.path)}
                    className="border-l border-[#e6ece5] px-1 py-5 first:border-l-0 xl:px-2"
                  >
                    <h2 className="sr-only">{item.label}</h2>
                    <ul className="space-y-1">
                      {links.map(({ label, path }) =>
                        <li key={path}>
                          <Link
                            to={path}
                            onClick={() => setDesktopNavOpen(false)}
                            aria-current={currentPath === path ? "page" : undefined}
                            className={`flex min-h-10 items-center justify-center rounded-md px-1 py-1.5 text-center text-sm leading-snug text-[#20282b] hover:bg-[#f5f6f6] focus-visible:outline-2 focus-visible:outline-offset-0 ${
                              currentPath === path ? "font-semibold" : ""
                            }`}
                          >
                            {label}
                          </Link>
                        </li>
                      )}
                    </ul>
                  </section>;
                })}
              </div>
            </div>
          </div>
        </motion.nav>}

        {/* ── Mobile Full-Screen Drawer ── */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden fixed inset-0 top-16 bg-white/98 backdrop-blur-xl z-40 overflow-y-auto"
            >
              <div className="px-5 py-6 space-y-1">
                {visibleNavItems.map((item) => (
                  <MobileNavGroup key={item.label} item={item} isActive={isActive} onNavigate={() => setMobileOpen(false)} />
                ))}
                <div className="pt-4 mt-4 border-t border-[#F0F0F0] space-y-2">
                  <Link
                    to="/join"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 w-full px-4 py-3.5 rounded-xl bg-[#1F4B43] text-white"
                    style={{ fontWeight: 600 }}
                  >
                    조합원 가입 <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/donate"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#E5E5E5] text-[#1F4B43]"
                    style={{ fontWeight: 500 }}
                  >
                    <Heart size={16} />후원하기
                  </Link>
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full text-center px-4 py-3 rounded-xl bg-[#F9F8F5] text-[#555]"
                    style={{ fontWeight: 500 }}
                  >
                    로그인
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ═══ MAIN ═══ */}
      <main className={`flex-1 ${isHome ? "" : "pt-16 lg:pt-[72px]"} pb-[calc(4rem+1px+env(safe-area-inset-bottom))] md:pb-0`}>
        {previewContent ?? pageContent}
      </main>

      {/* ═══ MOBILE BOTTOM NAV ═══ */}
      <MobileBottomNav isSenior={isSenior} />

      {/* ═══ FOOTER ═══ */}
      <footer className="hidden md:block bg-[#0F1A17] text-white/80 mt-auto">
        {/* CTA strip */}
        {!isHome && (
          <div className="bg-[#1F4B43]">
            <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-white text-lg" style={{ fontWeight: 600 }}>함께 만드는 건강한 마을</p>
                <p className="text-white/50 text-sm">조합원 가입, 자원봉사, 후원으로 함께해 주세요.</p>
              </div>
              <div className="flex gap-3">
                <Link to="/join" className="group px-5 py-2.5 rounded-full bg-white text-[#1F4B43] text-sm hover:bg-[#F7F2E8] transition-colors inline-flex items-center gap-2" style={{ fontWeight: 600 }}>
                  조합원 가입 <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link to="/donate" className="px-5 py-2.5 rounded-full border border-white/20 text-white text-sm hover:bg-white/10 transition-colors" style={{ fontWeight: 500 }}>
                  후원하기
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Main footer content */}
        <div className="max-w-[1200px] mx-auto px-6 py-12 md:py-16">
          <div className={`grid grid-cols-1 md:grid-cols-2 ${serviceUnits.length ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-10`}>
            {/* Brand */}
            <div className="lg:col-span-1">
              <div className="footer-brand mb-4">
                <NavbarBrand onDarkBackground />
                <span className="sr-only">{V.조합명}</span>
              </div>
              <p className="text-sm text-white/40 leading-relaxed mb-4">
                주민이 주인이 되어 만드는<br />
                비영리 의료·돌봄 공동체
              </p>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-white mb-4 text-sm" style={{ fontWeight: 600 }}>연락처</h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <Phone size={14} className="text-[#6E958B]" />
                  <span>{V.대표전화}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail size={14} className="text-[#6E958B]" />
                  <span>{V.이메일}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin size={14} className="text-[#6E958B] mt-0.5" />
                  <span>{V.주소}</span>
                </div>
              </div>
            </div>

            {/* Quick links */}
            <div>
              <h4 className="text-white mb-4 text-sm" style={{ fontWeight: 600 }}>바로가기</h4>
              <div className="space-y-2 text-sm">
                {[
                  { label: "조합소개", path: "/about" },
                  { label: "사업소 안내", path: "/services" },
                  { label: "공지사항", path: "/notices" },
                  { label: "커뮤니티", path: "/community" },
                  { label: "자원봉사", path: "/volunteer" },
                  { label: "문의하기", path: "/inquiries" },
                ].map((l) => (
                  <Link key={l.path} to={l.path} className="block text-white/50 hover:text-[#6E958B] transition-colors">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Service units */}
            {serviceUnits.length > 0 && <div>
              <h4 className="text-white mb-4 text-sm" style={{ fontWeight: 600 }}>사업소</h4>
              <div className="space-y-3 text-sm">
                {serviceUnits.map((unit) => (
                  <div key={unit.path}>
                    <p className="text-white/60" style={{ fontWeight: 500 }}>{unit.label}</p>
                    <p className="text-white/30 text-xs">{unit.desc} · {V.대표전화}</p>
                  </div>
                ))}
              </div>
            </div>}
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/8 mt-10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/25">
            <span>&copy; 2026 {V.조합명}. All rights reserved.</span>
            <div className="flex gap-4">
              <span className="hover:text-white/50 cursor-pointer transition-colors">개인정보처리방침</span>
              <span className="hover:text-white/50 cursor-pointer transition-colors">이용약관</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── Mobile Nav Group (accordion) ── */
function MobileNavGroup({ item, isActive, onNavigate }: {
  item: typeof NAV_ITEMS[0];
  isActive: (p: string) => boolean;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const groupClassName = `w-full flex items-center justify-between px-4 py-3.5 rounded-xl cursor-pointer transition-all font-semibold ${
    isActive(item.path) ? "bg-[#1F4B43]/6 text-[#1F4B43]" : open ? "bg-[#F9F8F5] text-[#1F2623]" : "text-[#333] hover:bg-[#FAFAFA]"
  }`;
  const GroupIcon = item.children[0]?.icon ?? Building2;
  const label = (
    <span className="flex items-center gap-2.5">
      <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${item.accent}0D` }}>
        <GroupIcon size={14} style={{ color: item.accent }} />
      </span>
      {item.label}
    </span>
  );
  if (item.children.length === 0) {
    return <Link to={item.path} onClick={onNavigate} className={groupClassName}>{label}</Link>;
  }

  return (
    <div className="rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={groupClassName}
      >
        {label}
        <ChevronDown size={18} className={`text-[#BBB] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pl-4 pb-2 pt-1 space-y-0.5">
              {item.children.map((child) => {
                const Icon = child.icon;
                return (
                  <Link
                    key={child.path}
                    to={child.path}
                    onClick={onNavigate}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm transition-colors ${
                      isActive(child.path) ? "text-[#1F4B43] bg-[#1F4B43]/5" : "text-[#666]"
                    }`}
                    style={{ fontWeight: 500 }}
                  >
                    <Icon size={15} className={isActive(child.path) ? "text-[#1F4B43]" : "text-[#BBB]"} />
                    {child.label}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
