import type { CSSProperties } from "react";
import { type LucideIcon } from "lucide-react";
import { Link } from "react-router";

export interface QuickMenuItem {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: string;
  lightColor: string;
}

interface QuickMenuSectionProps {
  items: QuickMenuItem[];
  isSenior?: boolean;
  className?: string;
}

export function QuickMenuSection({
  items,
  isSenior,
  className = "",
}: QuickMenuSectionProps) {
  return (
    <section className={`relative ${className}`}>
      <nav aria-label="홈 주요 서비스 바로가기">
        <div className="overflow-hidden rounded-[18px] bg-white/5 shadow-[0_16px_30px_-26px_rgba(17,31,38,0.3)] ring-1 ring-black/10 backdrop-blur-[2px]">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {items.map((item, index) => {
              const Icon = item.icon;
              const descId = `quick-menu-desc-${index}`;

              return (
                <Link
                  key={item.title}
                  to={item.href}
                  aria-describedby={
                    item.description ? descId : undefined
                  }
                  style={{ color: item.color, "--quick-menu-light": item.lightColor } as CSSProperties}
                  className="group flex min-h-[108px] items-center justify-center border-black/8 px-1.5 py-2 text-center transition-colors hover:bg-[color-mix(in_srgb,currentColor_18%,white)] focus-visible:bg-[color-mix(in_srgb,currentColor_18%,white)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current max-lg:even:border-l max-lg:[&:nth-child(n+3)]:border-t md:min-h-[118px] md:px-5 lg:border-l lg:first:border-l-0"
                >
                  <div className="flex max-w-full flex-col items-center gap-2">
                    <Icon
                      aria-hidden="true"
                      className="text-(--quick-menu-light) drop-shadow-[0_1px_2px_#142C24] group-hover:text-inherit group-hover:drop-shadow-none group-focus-visible:text-inherit group-focus-visible:drop-shadow-none"
                      size={isSenior ? 34 : 30}
                      strokeWidth={2.25}
                    />
                    <h3
                      className={isSenior ? "break-keep text-[22px] leading-[1.35]" : "break-keep text-[19px] leading-[1.3]"}
                      style={{ fontWeight: 700 }}
                    >
                      {item.title}
                    </h3>
                    {item.description ? (
                      <p
                        id={descId}
                        className={isSenior ? "text-[15px] leading-[1.45]" : "text-[12px] leading-relaxed"}
                      >
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </section>
  );
}
