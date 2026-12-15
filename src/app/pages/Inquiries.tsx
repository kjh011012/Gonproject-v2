import { Link } from "react-router";
import { ArrowUpRight, ChevronRight, Mail } from "lucide-react";
import { contactEmail } from "../components/shared";

export function InquiriesPage() {
  return <>
    <section className="subpage-hero-height flex items-center bg-[#1F4B43] text-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-6">
        <div className="mb-5 flex items-center gap-2 text-sm">
          <Link to="/">홈</Link><ChevronRight size={14} aria-hidden="true" /><span>문의하기</span>
        </div>
        <h1 className="text-[28px] font-bold md:text-[36px]">문의하기</h1>
      </div>
    </section>
    <section className="mx-auto max-w-[1200px] px-5 py-14 sm:px-6">
      <div className="max-w-xl space-y-4">
        <Mail size={26} className="text-[#1F4B43]" aria-hidden="true" />
        <h2 className="text-2xl font-bold text-[#1F4B43]">이메일 문의</h2>
        {contactEmail ? <>
          <p className="text-gray-700">문의 내용을 이메일로 보내 주세요. 확인 후 보내신 주소로 답변드립니다.</p>
          <p className="break-all text-sm text-gray-700">{contactEmail}</p>
          <a href={`mailto:${contactEmail}?subject=${encodeURIComponent("G온돌봄 문의")}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1F4B43] px-5 font-semibold text-white">
            이메일 보내기 <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </> : <p className="text-gray-700">공식 문의 이메일을 준비 중입니다.</p>}
      </div>
    </section>
  </>;
}
