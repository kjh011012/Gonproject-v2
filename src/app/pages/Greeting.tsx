import { Link } from "react-router";
import { motion } from "motion/react";
import type { Variants } from "motion/react";
import { ChevronRight, Quote, Users } from "lucide-react";
import { useSeniorMode } from "../components/SeniorModeContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { V } from "../components/shared";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } };

function Anim({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      variants={stagger}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const IMG_HERO = "https://images.unsplash.com/photo-1771411068337-dce562770ca7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBydXJhbCUyMHZpbGxhZ2UlMjBlbGRlcmx5JTIwY2FyZSUyMGNvbW11bml0eSUyMHdhcm18ZW58MXx8fHwxNzcyOTU5ODU0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";

const greetingParagraphs = [
  "강원도의 열악한 의료서비스의 현실속에서 횡성을 중심으로 준비하고 있는 G온돌봄의 설립은 많은 의미와 가치를 담고 있다고 봅니다.",
  "도시에서는 쉽게 이용할 수 있는 병의원이건만 농산촌에서는 그저 부럽고 힘겨운 의료서비스이기에 민간 주도로 스스로 조직을 만들고 시설을 준비하며 여러 건강증진 활동을 도모하고자 하는 것은 불균형한 농촌의 의료현실을 감안할 때 매우 중요하고 꼭 필요한 일이라 할 것입니다.",
  "건강하고 행복한 노후, 편안하게 내가 살고 있는 집에서 누리는 의사진료와 가정간호등의 의료서비스가 현실이 되어야 할 것이기에 앞장서게 되었습니다.",
  "우리 삶의 터전인 횡성의 자랑이 되고 안전하고 든든한 모두의 협의체가 마련되는 일에 적극 동참해주시길 간곡하게 바랍니다.",
];

export function GreetingPage() {
  const { isSenior } = useSeniorMode();

  return (
    <div className="contents">
      {/* ── Hero ── */}
      <section className="subpage-hero-height relative flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <ImageWithFallback src={IMG_HERO} alt="인사말" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1F1C]/90 via-[#1F4B43]/65 to-transparent" />
        </div>
        <div className="relative mx-auto w-full max-w-[1200px] px-5 sm:px-6">
          <div className="flex items-center gap-2 text-sm text-white/40 mb-6">
            <Link to="/" className="hover:text-white/70 transition-colors">홈</Link>
            <ChevronRight size={14} />
            <Link to="/about" className="hover:text-white/70 transition-colors">조합소개</Link>
            <ChevronRight size={14} />
            <span className="text-white/70">인사말</span>
          </div>
          <h1
            className={`text-white mb-4 ${isSenior ? "text-[34px] md:text-[44px]" : "text-[30px] md:text-[40px]"}`}
            style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700, lineHeight: 1.3 }}
          >
            인사말
          </h1>
          <p className="text-white/60 max-w-lg text-lg">
            {isSenior
              ? "발기인 대표가 드리는 따뜻한 인사입니다"
              : "지역 건강 공동체를 향한 첫 인사를 전합니다"}
          </p>
        </div>
      </section>

      {/* ── Main Greeting ── */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-[900px] mx-auto px-5 sm:px-6">
          <Anim>
            <motion.div variants={fadeUp} className="text-center mb-12 md:mb-16">
              
              <h2
                className="text-[#1F2623] text-[24px] md:text-[32px] mb-3"
                style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700, lineHeight: 1.4 }}
              >
                반갑습니다.
              </h2>
              <div className="w-12 h-[2px] bg-[#1F4B43] mx-auto" />
            </motion.div>
          </Anim>

          <Anim className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10 lg:gap-14 items-start">
            {/* Representative photo */}
            <motion.div variants={fadeUp} className="flex flex-col items-center lg:items-start">
              <div className="w-[220px] h-[280px] rounded-2xl overflow-hidden bg-[#F9F8F5] border border-[#E5E5E5] shadow-lg mb-5">
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1F4B43]/5 to-[#6E958B]/10">
                  <Users size={48} className="text-[#1F4B43]/20" />
                </div>
              </div>
              <div className="text-center lg:text-left">
                <p className="text-[#1F2623]" style={{ fontWeight: 700 }}>발기인 대표</p>
                <p className="text-sm text-[#999] mt-0.5">{V.조합명_짧게}</p>
              </div>
            </motion.div>

            {/* Greeting text */}
            <motion.div variants={fadeUp}>
              {/* Pull quote */}
              <div className="relative mb-8 pl-5 border-l-4 border-[#1F4B43]">
                <Quote size={24} className="text-[#1F4B43]/10 absolute -top-1 -left-1" />
                <p
                  className="text-[#1F4B43] text-lg md:text-xl italic"
                  style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 500, lineHeight: 1.7 }}
                >
                  "건강하고 행복한 노후, 편안하게 내가 살고 있는 집에서 누리는 의료서비스가 현실이 되어야 합니다."
                </p>
              </div>

              <div className="space-y-5 text-[#555] leading-[1.9]">
                {greetingParagraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {/* Signature */}
              <div className="mt-10 pt-8 border-t border-[#E5E5E5] text-right">
                <p className="text-[#777] mb-5">2026. 5.</p>
                <p className="text-[#1F2623] leading-relaxed" style={{ fontWeight: 700 }}>
                  (가칭)G온돌봄 의료복지사회적협동조합<br />
                  발기인 대표 이 재 명
                </p>
              </div>
            </motion.div>
          </Anim>
        </div>
      </section>

      {/* ── Values Strip ── */}
      

      {/* ── CTA ── */}
      <section className="py-12 bg-white border-t border-[#E5E5E5]">
        <div className="max-w-[900px] mx-auto px-5 sm:px-6 text-center">
          <Anim>
            <motion.div variants={fadeUp}>
              <p className="text-[#666] mb-5">
                {isSenior
                  ? "조합에 대해 더 알고 싶으시면 아래 버튼을 눌러주세요"
                  : "조합의 비전과 활동을 더 자세히 알아보세요"}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1F4B43] text-white text-sm hover:bg-[#2A6359] transition-colors"
                  style={{ fontWeight: 600 }}
                >
                  조합소개 보기
                </Link>
                <Link
                  to="/about/rights"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#D6CCBC] text-[#1F4B43] text-sm hover:bg-[#F9F8F5] transition-colors"
                  style={{ fontWeight: 600 }}
                >
                  환자권리장전
                </Link>
                <Link
                  to="/join"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#1F4B43] text-[#1F4B43] text-sm hover:bg-[#1F4B43]/5 transition-colors"
                  style={{ fontWeight: 600 }}
                >
                  조합원 가입하기
                </Link>
              </div>
            </motion.div>
          </Anim>
        </div>
      </section>
    </div>
  );
}
