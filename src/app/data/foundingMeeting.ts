import poster from "../../assets/notices/founding-meeting-poster.jpg";
import announcement from "../../assets/notices/founding-meeting-announcement.jpg";
import proxyForm from "../../assets/notices/founding-meeting-proxy.hwp?url";

export const FOUNDING_MEETING_INTRO = [
  "안녕하세요, G온돌봄 발기인회입니다 🙏",
  "그동안 설립에 동의해 주신 여러분 덕분에 드디어 창립총회를 개최합니다 👏",
] as const;

export const FOUNDING_MEETING_SCHEDULE = "2026년 12월 12일(토) 오후 3시~5시, 횡성군농업기술센터 대강당에서 창립총회를 개최합니다.";

export const FOUNDING_MEETING = {
  id: 12,
  type: "조합원",
  title: "창립총회 개최 안내",
  date: "2026-12-03",
  views: 0,
  hasFile: true,
  pinned: true,
  excerpt: `${FOUNDING_MEETING_INTRO.join(" ")} 📅 일시 : 12월 12일(토) 오후 3시 📍 장소 : 횡성군농업기술센터 대강당 (공근면 영서로 150)`,
  image: poster,
} as const;

export const FOUNDING_MEETING_ANNOUNCEMENT = announcement;
export const FOUNDING_MEETING_PROXY = {
  url: proxyForm,
  filename: "창립총회 위임장.hwp",
};
