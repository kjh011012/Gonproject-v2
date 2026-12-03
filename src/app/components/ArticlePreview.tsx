import type { ReactElement, ReactNode } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./ui/hover-card";

export function ArticlePreview({ children, title, body }: {
  children: ReactElement;
  title: string;
  body: ReactNode;
}) {
  return (
    <HoverCard openDelay={1100} closeDelay={220}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="z-[60] max-h-[min(70dvh,var(--radix-hover-card-content-available-height))] w-[min(29rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-xl border-[#EAE1D3] bg-white p-5 text-[#1F2623] shadow-xl [@media(any-hover:none)]:hidden"
      >
        <h5 className="mb-3 text-base font-bold">{title}</h5>
        <div className="space-y-3 text-sm leading-relaxed text-[#4A5553]">
          {body}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
