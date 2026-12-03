import { FOUNDING_MEETING_INTRO } from "../data/foundingMeeting";

export function FoundingMeetingNoticeBody() {
  return (
    <>
      <p>
        {FOUNDING_MEETING_INTRO[0]}<br />
        {FOUNDING_MEETING_INTRO[1]}
      </p>
      <p>
        📅 일시 : 12월 12일(토) 오후 3시<br />
        📍 장소 : 횡성군농업기술센터 대강당 (공근면 영서로 150)
      </p>
      <div>
        <p className="font-bold">✅ 꼭 챙겨 오세요</p>
        <ul className="list-disc pl-5">
          <li>직접 오시는 분 : 신분증 🪪</li>
          <li>
            못 오시는 분 : 위임장을 써서 대신 오실 분께 맡겨 주세요<br />
            (대신 오시는 분 신분증도 필요합니다)
          </li>
        </ul>
      </div>
      <p>📌 첨부한 공고문에 게시된 회의 안건을 확인해주세요.</p>
      <p>
        나와 내 이웃이 더 건강하게<br />
        농산어촌에서도 살던 곳에서 치료 받고 치유 하는<br />
        (가칭)G온돌봄의료복지사회적협동조합 정식으로 첫 발을 내딛는 자리입니다 🌱
      </p>
      <p className="font-bold">한 분 한 분의 참석이 꼭 필요합니다 💚</p>
      <p>
        ☎️ 문의<br />
        이재명 발기인대표 <a href="tel:01094350053" className="underline">010-9435-0053</a><br />
        하철수 준비위원 <a href="tel:01050860098" className="underline">010-5086-0098</a>
      </p>
    </>
  );
}
