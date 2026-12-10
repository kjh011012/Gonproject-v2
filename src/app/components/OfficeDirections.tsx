import { useId, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Check, Copy, MapPin } from "lucide-react";
import { OFFICE_ADDRESS, OFFICE_STREET_ADDRESS } from "../data/office";
import { V } from "./shared";

const addressQuery = encodeURIComponent(OFFICE_STREET_ADDRESS);
const MAP_LINKS = [
  { label: "네이버 지도", href: `https://map.naver.com/p/search/${addressQuery}` },
  { label: "카카오맵", href: `https://map.kakao.com/?q=${addressQuery}` },
  { label: "구글 지도", href: `https://www.google.com/maps/search/?api=1&query=${addressQuery}` },
];

export function OfficeDirections({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const headingId = useId();
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(OFFICE_ADDRESS);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  }

  return (
    <section aria-labelledby={headingId} className="grid gap-3 rounded-[30px] border border-[#E5E0D6] bg-[#F2EEE6] p-2.5 shadow-[0_24px_50px_-42px_#5B5142] sm:gap-4 sm:p-3.5 lg:grid-cols-[minmax(0,0.93fr)_minmax(0,1.07fr)]">
      <div className="relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-[22px] border border-[#E9E2D4] bg-[#FFFCF5] p-5 text-[#202E48] sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[58%] overflow-hidden bg-[linear-gradient(135deg,#EDF1F8,transparent_72%)] [mask-image:linear-gradient(to_right,transparent,#000_45%)]">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#5375A325_1px,transparent_1px),linear-gradient(to_bottom,#5375A325_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:radial-gradient(ellipse_at_top_right,#000_12%,transparent_78%)]" />
          <div className="absolute top-[-38px] right-[5.25rem] h-[7.5rem] w-20 rounded-br-[2.75rem] border-r-2 border-b-2 border-dashed border-[#587BB5]/65" />
          <div className="absolute top-[5rem] right-4 h-16 w-[4.4rem] rounded-tl-[2.6rem] border-t-2 border-l-2 border-dashed border-[#587BB5]/65" />
          <div className="absolute top-[4.75rem] right-3 size-3 rounded-full bg-[#C46043] ring-[5px] ring-[#F5D9CB] sm:right-4" />
        </div>
        <div className="mb-6">
          <span className="mb-4 grid size-12 place-items-center rounded-2xl border border-[#ECD6C9] bg-[#F7E4D9] text-[#A7442E]">
            <MapPin aria-hidden="true" size={25} />
          </span>
          <Heading id={headingId} className="text-[34px] font-bold leading-tight tracking-[-0.035em] md:text-[44px]">오시는 길</Heading>
          <address className="mt-4 border-t border-[#DED9CF] pt-4 not-italic">
            <p className="break-keep text-xl font-semibold leading-snug">{OFFICE_ADDRESS}</p>
            <p className="mt-1.5 break-keep text-sm leading-relaxed text-[#5B6273]">{V.조합명}</p>
          </address>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void copyAddress()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#284573] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1C355D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#284573]">
              {copyStatus === "copied" ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
              {copyStatus === "copied" ? "복사 완료" : "주소 복사"}
            </button>
            {Heading === "h2" && (
              <Link to="/about/directions" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#DBDFE6] bg-white/70 px-3.5 text-sm font-semibold text-[#284573] transition-colors hover:bg-[#EDF1F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#284573]">
                교통편 안내 <ArrowRight aria-hidden="true" size={16} />
              </Link>
            )}
          </div>
          <span role="status" className={copyStatus === "error" ? "mt-2 block text-sm text-[#5B6273]" : "sr-only"}>
            {copyStatus === "error" ? "주소를 선택해서 복사해 주세요." : copyStatus === "copied" ? "사무실 주소를 복사했습니다." : ""}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-[#E3E4E8] bg-[#FCFCFA]">
        <iframe
          src={`https://www.google.com/maps?q=${addressQuery}&z=16&hl=ko&output=embed`}
          title="G온돌봄 사무실 위치 지도"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="block min-h-[260px] w-full flex-1 border-0 bg-[#EDF1F8] lg:min-h-[300px]"
          allowFullScreen
        />
        <ul className="grid grid-cols-3 divide-x divide-[#E3E4E8] border-t border-[#E3E4E8]">
          {MAP_LINKS.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label}에서 사무실 위치 보기 (새 창)`}
                className="flex min-h-12 items-center justify-center gap-1 px-1 text-center text-xs font-semibold text-[#284573] transition-colors hover:bg-[#EDF1F8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#284573] sm:gap-2 sm:text-sm"
              >
                {label}<ArrowUpRight aria-hidden="true" className="size-3 shrink-0 sm:size-4" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
