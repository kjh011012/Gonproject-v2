import { NavLink } from "react-router";
import { motion } from "motion/react";
import { FilePenLine, MapPinCheckInside, type LucideIcon } from "lucide-react";
import instagramBrand from "../../assets/instagram-brand.svg";
import naverBrand from "../../assets/naver-brand.svg";

interface QuickLink {
  label: string;
  to?: string;
  href?: string;
  icon: LucideIcon | string;
  color: string;
  iconColor?: string;
}

const quickLinks: QuickLink[] = [
  { to: "/join", label: "가입신청", icon: FilePenLine, color: "#9A4E35" },
  { href: import.meta.env.VITE_INSTAGRAM_URL?.trim(), label: "인스타그램", icon: instagramBrand, color: "#AC286C", iconColor: "#D62976" },
  { href: import.meta.env.VITE_NAVER_CAFE_URL?.trim(), label: "네이버 카페", icon: naverBrand, color: "#08783F", iconColor: "#03C75A" },
  { to: "/about/directions", label: "오시는길", icon: MapPinCheckInside, color: "#33666C" },
];

function QuickLinkItem({ item, mobile, isSenior }: { item: QuickLink; mobile?: boolean; isSenior: boolean }) {
  const { to, href, label, icon: Icon, color, iconColor } = item;
  const iconClass = mobile ? "size-5 shrink-0" : "size-7 shrink-0 xl:size-8";
  const layout = mobile
    ? `flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center font-semibold leading-tight ${isSenior ? "text-[11px]" : "text-[10px]"}`
    : `flex min-h-[84px] flex-col items-center justify-center gap-1 px-1 py-[5px] text-center font-bold leading-tight xl:min-h-[92px] ${isSenior ? "text-lg" : "text-base"}`;
  const linkClass = `${layout} transition-colors hover:bg-black/4 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current`;
  const content = (
    <>
      {typeof Icon === "string" ? (
        <span
          aria-hidden="true"
          className={`${iconClass} mask-contain mask-center mask-no-repeat`}
          style={{ maskImage: `url("${Icon}")`, backgroundColor: iconColor }}
        />
      ) : (
        <Icon aria-hidden="true" className={iconClass} strokeWidth={2.15} />
      )}
      <span className="whitespace-nowrap">{label}</span>
    </>
  );

  return (
    <li className="min-w-0" style={{ color }}>
      {to ? (
        <NavLink
          to={to}
          className={mobile ? `${linkClass} aria-[current=page]:bg-[#EFF4EF]` : linkClass}
        >
          {content}
        </NavLink>
      ) : href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{content}</a>
      ) : (
        <span className={layout} aria-disabled="true">
          {content}
          <span className={mobile ? "text-[9px] text-[#626762]" : "text-[11px] font-medium text-[#626762]"}>준비 중</span>
        </span>
      )}
    </li>
  );
}

export function DesktopQuickLinks({ isSenior, reduceMotion }: { isSenior: boolean; reduceMotion: boolean | null }) {
  return (
    <motion.nav
      aria-label="조합 고정 바로가기"
      initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
      className="fixed right-5 bottom-6 z-30 hidden w-[116px] max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-[20px] bg-white shadow-lg shadow-black/12 ring-1 ring-black/10 md:block xl:right-7 xl:w-[124px]"
    >
      <ul className="divide-y divide-black/8">
        {quickLinks.map((item) => <QuickLinkItem key={item.label} item={item} isSenior={isSenior} />)}
      </ul>
    </motion.nav>
  );
}

export function MobileBottomNav({ isSenior }: { isSenior: boolean }) {
  return (
    <nav
      aria-label="모바일 하단 바로가기"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#DFE7DF] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {quickLinks.map((item) => <QuickLinkItem key={item.label} item={item} isSenior={isSenior} mobile />)}
      </ul>
    </nav>
  );
}
