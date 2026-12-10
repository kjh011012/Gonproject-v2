import { Link } from "react-router";
import { ArrowUpRight, BusFront, CarFront, ChevronRight, Footprints } from "lucide-react";
import { OfficeDirections } from "../components/OfficeDirections";
import { OFFICE_COORDINATES, OFFICE_STREET_ADDRESS } from "../data/office";

const officePin = `${encodeURIComponent(OFFICE_STREET_ADDRESS)},${OFFICE_COORDINATES}`;
const officeRouteUrl = `https://map.kakao.com/link/to/${officePin}`;
const VISIT_OPTIONS = [
  {
    kind: "bus",
    title: "버스로 오실 때",
    icon: BusFront,
    tone: "bg-[#DDECDD] text-[#285B47]",
    steps: [
      { label: "시외버스", text: "횡성시외버스터미널(횡성읍 횡성로 377)에서 내린 뒤 아래 도보 경로를 따라오세요." },
      { label: "농어촌버스", text: "11·12·13번 등 횡성농협 정류장(81111)에 정차하는 버스를 이용하세요. 출발지에 따라 진행 방향과 정차 여부를 확인하세요." },
      { label: "하차 후", text: "횡성농협에서 사무실까지는 직선 약 260m입니다. 지도에서 한우로 324를 찾은 뒤 건물 2층으로 올라오세요." },
    ],
    links: [
      { label: "시외버스 시간표", href: "https://www.hsg.go.kr/tour/contents.do?key=1402" },
      { label: "농어촌버스 시간표", href: "https://www.hsg.go.kr/tour/contents.do?key=1403" },
    ],
  },
  {
    kind: "car",
    title: "자가용으로 오실 때",
    icon: CarFront,
    tone: "bg-[#F3E5D3] text-[#79512E]",
    steps: [
      { label: "목적지 입력", text: "내비게이션에 ‘강원 횡성군 횡성읍 한우로 324’를 입력하세요. 지번으로 검색할 때는 ‘횡성읍 읍상리 497’입니다." },
      { label: "주차가 필요할 때", text: "횡성군에서 안내하는 읍상2공영주차장(횡성읍 읍상리 514-2)을 이용할 수 있습니다." },
      { label: "주차 후", text: "목적지를 다시 한우로 324로 맞춰 도보로 이동한 뒤, 건물 2층 사무실로 오세요." },
    ],
    links: [
      { label: "사무실 길찾기", href: officeRouteUrl },
      { label: "읍상2공영주차장 지도", href: `https://map.kakao.com/link/search/${encodeURIComponent("횡성군 읍상리 514-2")}` },
    ],
  },
  {
    kind: "walk",
    title: "걸어서 오실 때",
    icon: Footprints,
    tone: "bg-[#DDE9EF] text-[#31576C]",
    steps: [
      { label: "출발지 입력", text: "아래 버튼을 눌러 카카오맵을 열고, 출발지 주소나 장소 이름을 입력하세요." },
      { label: "도보 경로 확인", text: "이동 수단에서 도보를 선택하면 한우로 324까지의 거리와 예상 시간을 확인할 수 있습니다." },
      { label: "도착", text: "한우로에서 건물 번호 324를 확인하세요. 건물 2층에 G온돌봄 사무실이 있습니다." },
    ],
    links: [
      { label: "출발지 직접 입력", href: officeRouteUrl },
    ],
  },
];

export function DirectionsPage() {
  return (
    <div className="bg-[#F4F7F2] bg-[radial-gradient(ellipse_at_top_right,#E0ECE0,transparent_50%)]">
      <div className="mx-auto max-w-[1180px] px-5 py-9 sm:px-6 md:py-14">
        <nav aria-label="현재 위치" className="mb-6 flex items-center gap-2 text-sm text-[#315B4F]">
          <Link to="/" className="hover:underline">홈</Link>
          <ChevronRight aria-hidden="true" size={14} />
          <Link to="/about" className="hover:underline">조합소개</Link>
          <ChevronRight aria-hidden="true" size={14} />
          <span aria-current="page">오시는 길</span>
        </nav>
        <OfficeDirections heading="h1" />

        <section aria-labelledby="office-travel-title" className="mt-12 md:mt-16">
          <h2 id="office-travel-title" className="mb-5 text-[26px] font-bold tracking-tight text-[#173D34] md:mb-7 md:text-[32px]">교통편 안내</h2>
          <ul className="grid gap-4 lg:grid-cols-3 lg:gap-5">
            {VISIT_OPTIONS.map(({ kind, title, icon: Icon, tone, steps, links }) => (
              <li key={kind} className="flex min-w-0 flex-col rounded-[22px] border border-[#DBE6DB] bg-[#FEFFFC] p-5 shadow-[0_16px_24px_-23px_#315B4F] sm:p-6">
                <div className="flex items-center gap-3">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon aria-hidden="true" size={22} /></span>
                  <h3 className="break-keep text-lg font-bold text-[#173D34]">{title}</h3>
                </div>
                <ol className="my-5 space-y-4">
                  {steps.map(({ label, text }, index) => (
                    <li key={label} className="flex gap-3">
                      <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#F0F5EE] text-xs font-semibold text-[#365E4F]">{index + 1}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#234B3E]">{label}</p>
                        <p className="mt-0.5 break-keep text-sm leading-relaxed text-[#4D6259]">{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className={`mt-auto gap-2.5 border-t border-[#E3EBE2] pt-4 ${kind === "bus" ? "grid grid-cols-2" : "flex flex-wrap justify-center"}`}>
                  {links.map(({ label, href }, index) => (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-center font-semibold leading-4 ${kind === "bus"
                      ? `text-[13px] ${index === 0 ? "bg-[#E5EDF7] text-[#254E79] hover:bg-[#D8E6F6]" : "bg-[#E0F0E6] text-[#255740] hover:bg-[#D2E8DB]"}`
                      : "bg-[#EAF2E8] text-sm text-[#275244] hover:bg-[#DCE9DA]"}`}>
                      {kind === "bus" && <BusFront aria-hidden="true" size={16} className="shrink-0" />}
                      <span className={kind === "bus" ? "break-keep" : undefined}>{label}</span>
                      {kind !== "bus" && <ArrowUpRight aria-hidden="true" size={14} className="shrink-0" />}
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-[#526A60]">
            공영주차장 위치는 <a href="https://www.hsg.go.kr/www/contents.do?key=1024" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">횡성군 주차장 현황</a>에서 확인할 수 있습니다.
          </p>
        </section>
      </div>
    </div>
  );
}
