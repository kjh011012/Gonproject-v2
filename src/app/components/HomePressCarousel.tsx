import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Newspaper, Play, X } from "lucide-react";
import { PublicPostFeedback, usePublicPosts } from "../hooks/public/usePosts";
import { postDate, postImage } from "../lib/api/posts";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "./ui/carousel";

const carouselControlClass = "static size-11 shrink-0 translate-y-0 border-[#D7E2D9] bg-white text-[#315B4F] hover:bg-[#EAF2EB] hover:text-[#173D34]";

export function HomePressCarousel({ reduceMotion }: { reduceMotion: boolean | null }) {
  const query = usePublicPosts("media-docs", { pageSize: 4 });
  const [api, setApi] = useState<CarouselApi>();
  const [visibleSlides, setVisibleSlides] = useState<number[]>([]);
  const [canBrowse, setCanBrowse] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);

  useEffect(() => {
    if (!api) return;
    function syncVisibleSlides() {
      const visible = api.slidesInView();
      setVisibleSlides(visible);
      setPlaying((current) => visible.some((index) => query.data?.[index]?.id === current) ? current : null);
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
  }, [api, query.data]);

  return (
    <Carousel
      className="min-w-0"
      aria-labelledby="home-press-title"
      setApi={setApi}
      opts={{ align: "start", inViewThreshold: 0.5, duration: reduceMotion ? 0 : 24, watchDrag: query.items.length > 1 }}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="home-press-title" className="whitespace-nowrap text-2xl font-bold tracking-tight text-[#173D34] md:text-[32px]">언론보도</h2>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link to="/community/press" aria-label="언론보도 전체보기" className="text-sm font-medium text-[#315B4F] underline-offset-4 hover:underline">전체보기</Link>
          {canBrowse && (
            <div className="flex items-center gap-1.5">
              <CarouselPrevious variant="outline" aria-label="언론보도 이전 게시물" className={carouselControlClass} />
              <CarouselNext variant="outline" aria-label="언론보도 다음 게시물" className={carouselControlClass} />
            </div>
          )}
        </div>
      </div>
      <PublicPostFeedback query={query} />
      {query.items.length > 0 && (
        <CarouselContent className="[touch-action:pan-y_pinch-zoom]">
          {query.items.map((post, index) => {
            const href = `/community/press/${post.id}`;
            const image = postImage(post);
            const video = post.kind === "video" && post.videoId;
            const visible = visibleSlides.includes(index);
            const isPlaying = video && visible && playing === post.id;
            const date = post.reportDate || postDate(post);
            return (
              <CarouselItem
                key={post.id}
                aria-label={`${index + 1} / ${query.items.length}`}
                aria-hidden={!visible}
                className={query.items.length > 1 ? "basis-[88%] sm:basis-1/2" : undefined}
              >
                <article className="relative isolate h-[216px] overflow-hidden rounded-2xl border border-[#D7E2D9] bg-[#253B33] sm:h-[240px]">
                  {isPlaying ? (
                    <div className="grid h-full place-items-center bg-black">
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?autoplay=1&playsinline=1`}
                        title={post.title}
                        className="aspect-video max-h-full w-full border-0"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                      <button type="button" aria-label="영상 닫기" onClick={() => setPlaying(null)} className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white">
                        <X aria-hidden="true" size={18} />
                      </button>
                    </div>
                  ) : (
                    <>
                      {image ? (
                        <ImageWithFallback src={image} alt="" loading="lazy" className="h-full w-full object-contain" />
                      ) : (
                        <div aria-hidden="true" className="grid h-full place-items-center bg-gradient-to-br from-[#456457] to-[#2A4339] text-white/55">
                          <Newspaper size={34} strokeWidth={1.45} />
                        </div>
                      )}
                      <Link
                        to={href}
                        tabIndex={visible ? 0 : -1}
                        className="group absolute inset-0 flex flex-col justify-end bg-[linear-gradient(to_top,#101C17ED_0%,#101C1773_29%,transparent_58%)] px-4 pb-3 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                      >
                        <span className="line-clamp-2 break-words font-bold leading-snug underline-offset-4 group-hover:underline">{post.title}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/85">
                          {post.source && <span>{post.source}</span>}
                          <time dateTime={date} className="tabular-nums">{date}</time>
                        </span>
                      </Link>
                      {video && (
                        <button
                          type="button"
                          tabIndex={visible ? 0 : -1}
                          aria-label={`${post.title} 영상 재생`}
                          onClick={() => setPlaying(post.id)}
                          className="absolute left-1/2 top-[43%] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#173D34] shadow-lg transition-colors hover:bg-[#EAF2EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                          <Play aria-hidden="true" size={17} fill="currentColor" />
                        </button>
                      )}
                    </>
                  )}
                </article>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      )}
    </Carousel>
  );
}
