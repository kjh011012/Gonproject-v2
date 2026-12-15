import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Car, HandHeart, Leaf, Stethoscope } from "lucide-react";
import { PHASE1_API_BASE_URL, requestJson } from "../lib/api/client";
import { SubpagePlaceholder } from "./SubpagePlaceholder";

export type PublicCatalogItem = {
  id: number;
  publicName: string;
  summaryNormal: string;
  descriptionNormal: string | null;
  subtitle: string | null;
  coverUrl: string | null;
  icon: string | null;
  items: string[];
};
export type ServiceHero = { hero_image?: string; hero_title?: string; hero_subtitle?: string };
const icons = { car: Car, handHeart: HandHeart, leaf: Leaf, stethoscope: Stethoscope };

export function ServiceCatalogView({ items, hero }: { items: PublicCatalogItem[]; hero: ServiceHero }) {
  return <>
    <section className="subpage-hero-height relative isolate flex items-center overflow-hidden bg-[#1F4B43] text-white">
      {hero.hero_image && <>
        <img src={hero.hero_image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/55" />
      </>}
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-6">
        <p className="mb-3 text-sm"><Link to="/">홈</Link> <span aria-hidden="true">›</span> 사업소 안내</p>
        <h1 className="text-[28px] font-bold md:text-[36px]">{hero.hero_title || "사업소 안내"}</h1>
        {hero.hero_subtitle && <p className="mt-3">{hero.hero_subtitle}</p>}
      </div>
    </section>
    <section className="mx-auto grid w-full max-w-[1200px] gap-5 px-5 py-12 sm:px-6 md:grid-cols-2">
      {items.map((item) => {
        const Icon = icons[item.icon as keyof typeof icons] ?? Stethoscope;
        return <article key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {item.coverUrl && <img src={item.coverUrl} loading="lazy" alt="" className="h-52 w-full object-cover" />}
          <div className="space-y-3 p-6">
            <Icon size={23} className="text-[#1F4B43]" aria-hidden="true" />
            <h2 className="text-xl font-semibold">{item.publicName}</h2>
            {item.subtitle && <p className="text-sm text-gray-600">{item.subtitle}</p>}
            <p className="text-sm">{item.summaryNormal}</p>
            {item.descriptionNormal && <p className="whitespace-pre-line text-sm text-slate-700">{item.descriptionNormal}</p>}
            {item.items.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{item.items.map((entry, index) => <li key={index}>{entry}</li>)}</ul>}
          </div>
        </article>;
      })}
      {!items.length && <p className="text-sm text-slate-600">서비스 안내를 준비하고 있습니다.</p>}
    </section>
  </>;
}

export function ServicesPage() {
  const [catalog, setCatalog] = useState<{ items: PublicCatalogItem[]; hero: ServiceHero } | null>(null);
  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<PublicCatalogItem[]>("/public/service-catalog?page_size=300", {}, PHASE1_API_BASE_URL),
      requestJson<ServiceHero>("/public/service-catalog/settings", {}, PHASE1_API_BASE_URL),
    ]).then(([items, hero]) => {
      if (active) setCatalog({ items: items.data, hero: hero.data });
    }).catch(() => {
      if (active) setCatalog({ items: [], hero: {} });
    });
    return () => { active = false; };
  }, []);
  if (!catalog || (!catalog.items.length && !catalog.hero.hero_title)) return <SubpagePlaceholder pagePath="/services" />;
  return <ServiceCatalogView {...catalog} />;
}
