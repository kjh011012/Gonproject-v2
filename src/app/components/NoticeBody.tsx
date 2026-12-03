import { FOUNDING_MEETING } from "../data/foundingMeeting";
import { FoundingMeetingNoticeBody } from "./FoundingMeetingNoticeBody";

export function NoticeBody({ id, excerpt }: { id: number; excerpt: string }) {
  const isFoundingMeeting = id === FOUNDING_MEETING.id;
  const isJuneRegularMeeting = id === 11;

  return (
    <>
      {!isFoundingMeeting && <p>{excerpt}</p>}
      {isFoundingMeeting ? (
        <FoundingMeetingNoticeBody />
      ) : isJuneRegularMeeting ? (
        <>
          <p>이번 6월 정기모임은 맛있는 고기를 함께 구워 먹으며 조합의 현재와 앞으로의 이야기를 나누는 시간으로 준비했습니다.</p>
          <p>일시: 2026년 6월 21일 일요일 오후 4시</p>
          <p>장소: 횡성 고라데이마을(강원 횡성군 청일면 봉명로 375-1)</p>
          <p>주요 프로그램: 정을 나누는 식탁, 조합현황 보고</p>
          <p className="text-[#7A8584] text-sm">문의: 발기인대표 이재명 010-9435-0053</p>
        </>
      ) : (
        <>
          <p>해당 안내와 관련된 세부 사항은 조합 사무국으로 문의하시면 안내받으실 수 있습니다. 조합원 여러분의 양해와 협조를 부탁드립니다.</p>
          <p>변경 사항이 있을 경우, 추가 공지를 통해 안내드리겠습니다. 항상 조합원 여러분의 건강과 안전을 최우선으로 생각하겠습니다.</p>
          <p className="text-[#7A8584] text-sm">문의: 조합 사무국 (운영시간 내 전화 가능)</p>
        </>
      )}
    </>
  );
}
