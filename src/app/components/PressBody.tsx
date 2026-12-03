export function PressBody({ excerpt, source }: { excerpt: string; source: string }) {
  return (
    <>
      <p>{excerpt}</p>
      <p>이 기사에 대한 자세한 내용은 해당 언론사 웹사이트에서 원문을 확인하실 수 있습니다. (가칭)G온돌봄 의료복지사회적협동조합은 지역 의료 사각지대 해소를 위해 꾸준히 노력하고 있습니다.</p>
      <p>조합 관계자는 "앞으로도 지역 주민과 함께 건강한 공동체를 만들어 나가겠다"며, "많은 분들의 관심과 응원이 큰 힘이 된다"고 전했다.</p>
      <p className="text-[#7A8584] text-sm mt-4">※ 본 기사는 {source}에 게재된 내용을 바탕으로 작성되었습니다.</p>
    </>
  );
}
