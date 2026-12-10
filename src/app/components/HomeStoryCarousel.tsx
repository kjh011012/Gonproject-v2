import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { PublicPostFeedback, usePublicPosts } from "../hooks/public/usePosts";
import { postDate, postImage } from "../lib/api/posts";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "./ui/carousel";

const panels = {
  "coop-stories": { title: "지금 우리 조합은", listPath: "/community/resources", detailPath: "/community/coop" },
  events: { title: "우리의 활동", listPath: "/community", detailPath: "/community/health" },
} as const;

const controlClass = "static size-9 shrink-0 translate-y-0 border-[#D7E2D9] bg-white text-[#315B4F] hover:bg-[#EAF2EB] hover:text-[#173D34] md:size-11";

export function HomeStoryCarousel({ board, isSenior, reduceMotion }: {
  board: keyof typeof panels;
  isSenior: boolean;
  reduceMotion: boolean | null;
}) {
  const { title, listPath, detailPath } = panels[board];
  const overlayText = board === "events";
  const headingId = `home-${board}-title`;
  const query = usePublicPosts(board, { pageSize: 4, home: board === "events" ? true : undefined });
  const [api, setApi] = useState<CarouselApi>();
  const [visibleSlides, setVisibleSlides] = useState<number[]>([]);
  const [canBrowse, setCanBrowse] = useState(false);

  useEffect(() => {
    if (!api) return;

    function syncVisibleSlides() {
      setVisibleSlides(api.slidesInView());
    }

    function syncLayout() {
      setCanBrowse(api.scrollSnapList().length > 1);
      syncVisibleSlides();
    }

    syncLayout();
    api.on("slidesInView", syncVisibleSlides);
    api.on("reInit", syncLayout);
    return () => {
      api.off("slidesInView", syncVisibleSlides);
      api.off("reInit", syncLayout);
    };
  }, [api]);

  return (
    <Carousel
      className="min-w-0"
      aria-labelledby={headingId}
      setApi={setApi}
      opts={{ align: "start", inViewThreshold: 0.5, duration: reduceMotion ? 0 : 24, watchDrag: query.items.length > 1 }}
    >
      <div className="mb-5 flex min-h-11 items-center justify-between gap-2 border-b border-[#D7E2D9] pb-3">
        <h2 id={headingId} className="whitespace-nowrap text-xl font-bold tracking-tight text-[#173D34] sm:text-2xl md:text-[32px]">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <Link to={listPath} aria-label={`${title} 전체보기`} className="text-sm font-medium text-[#315B4F] underline-offset-4 hover:underline">
            전체보기
          </Link>
          {canBrowse && (
            <div className="flex items-center gap-1">
              <CarouselPrevious variant="outline" aria-label={`${title} 이전 게시물`} className={controlClass} />
              <CarouselNext variant="outline" aria-label={`${title} 다음 게시물`} className={controlClass} />
            </div>
          )}
        </div>
      </div>
      <PublicPostFeedback query={query} />
      {query.items.length > 0 && (
        <CarouselContent className="items-stretch pb-2 [touch-action:pan-y_pinch-zoom]">
          {query.items.map((post, index) => {
            const image = postImage(post);
            const date = post.eventDate || postDate(post);
            const summary = (isSenior && post.summarySenior) || post.summaryNormal;
            const visible = visibleSlides.length === 0 || visibleSlides.includes(index);

            return (
              <CarouselItem
                key={post.id}
                aria-label={`${index + 1} / ${query.items.length}`}
                aria-hidden={!visible}
                className={query.items.length > 1 ? "basis-[88%] sm:basis-1/2" : undefined}
              >
                <Link
                  to={`${detailPath}/${post.id}`}
                  tabIndex={visible ? undefined : -1}
                  className={`group relative isolate flex h-full flex-col overflow-hidden rounded-[22px] border border-[#DEE7DE] shadow-[0_8px_16px_-14px_#34584A] focus-visible:outline-2 focus-visible:-outline-offset-4 ${overlayText ? "min-h-[280px] justify-end bg-[#253B33] focus-visible:outline-white xl:min-h-[310px]" : "bg-white focus-visible:outline-[#315B4F]"}`}
                >
                  <div className={`home-card-reflection grid place-items-center overflow-hidden ${overlayText ? "absolute inset-0 text-white/70" : "relative h-36 shrink-0 bg-[#EAF0E8] text-[#526F62] xl:h-44"}`}>
                    {image ? (
                      <ImageWithFallback src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <BookOpen size={28} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {post.kind === "video" && (
                      <span className={`absolute right-2 z-10 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#315B4F] ${overlayText ? "top-2" : "bottom-2"}`}>
                        <Play size={11} fill="currentColor" aria-hidden="true" /> 영상
                      </span>
                    )}
                  </div>
                  {overlayText && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#101C17F5_0%,#101C17D9_30%,#101C175C_58%,transparent_80%)]" />}
                  <div className={`relative flex flex-col p-4 ${overlayText ? "text-white" : "flex-1 text-[#173D34]"}`}>
                    <p className={`mb-2 flex flex-wrap gap-x-2 text-xs font-medium ${overlayText ? "text-white/85" : "text-[#526F62]"}`}>
                      {post.category && <span>{post.category}</span>}
                      <time dateTime={date} className="tabular-nums">{date}</time>
                    </p>
                    <h3 className="line-clamp-2 break-words text-lg font-bold leading-snug">{post.title}</h3>
                    {summary && <p className={`mt-2 line-clamp-2 break-words text-sm leading-relaxed ${overlayText ? "text-white/90" : "text-[#5D6863]"}`}>{summary}</p>}
                    <div className="mt-auto flex justify-end pt-3">
                      <span aria-hidden="true" className={`grid size-8 place-items-center ${overlayText ? "" : "rounded-full bg-[#EDF3ED] text-[#315B4F]"}`}>
                        <ArrowRight size={17} />
                      </span>
                    </div>
                  </div>
                </Link>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      )}
    </Carousel>
  );
}
