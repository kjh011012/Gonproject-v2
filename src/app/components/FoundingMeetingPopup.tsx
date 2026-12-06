import { useRef, useState } from "react";
import { Link } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { usePublicPost } from "../hooks/public/usePosts";
import { mediaUrl, postImage } from "../lib/api/posts";

const POSTER_WIDTH = 2481;
const POSTER_HEIGHT = 3509;
const POSTER_RATIO = POSTER_WIDTH / POSTER_HEIGHT;

export function FoundingMeetingPopup() {
  const [open, setOpen] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { data: post } = usePublicPost("notices", 12);
  if (!post || !postImage(post)) return null;
  const detailPath = `/community/notices/${post.id}`;

  function dismiss() {
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/55" />
        <Dialog.Content
          ref={contentRef}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            contentRef.current?.focus({ preventScroll: true });
          }}
          className="fixed top-1/2 left-1/2 z-[101] flex max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-white shadow-2xl outline-none"
          style={{ width: `min(${70 * POSTER_RATIO}dvh, ${580 * POSTER_RATIO}px)` }}
        >
          <Dialog.Title className="sr-only">{post.title}</Dialog.Title>
          <Dialog.Description className="sr-only">{post.summaryNormal}</Dialog.Description>
          <Dialog.Close
            aria-label="닫기"
            className="group absolute top-1 right-4 z-10 grid size-11 cursor-pointer place-items-center rounded-md text-[#1F4B43] transition-colors hover:text-[#B33D1D] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1F4B43]"
          >
            <X
              size={20}
              strokeWidth={3}
              aria-hidden="true"
              className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover:scale-115"
            />
          </Dialog.Close>
          <div className="relative flex min-h-0 flex-col overflow-hidden rounded-t-xl">
          <div
            role="region"
            aria-label="창립총회 안내 포스터와 공식 공고문"
            tabIndex={0}
            onScroll={(event) => {
              const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
              const maxScroll = scrollHeight - clientHeight;
              setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0);
            }}
            className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1F4B43]"
            style={{ aspectRatio: `${POSTER_WIDTH} / ${POSTER_HEIGHT}` }}
          >
            <Link to={detailPath} aria-label="창립총회 공지 자세히 보기" onClick={dismiss} className="block bg-[#F7F7F5]">
              <img
                src={postImage(post)}
                alt=""
                width={POSTER_WIDTH}
                height={POSTER_HEIGHT}
                className="block h-auto w-full"
              />
            </Link>
            {post.extraImage && <img
              src={mediaUrl(post.extraImage)}
              alt="창립총회 개최 공식 공고문"
              width={POSTER_WIDTH}
              height={POSTER_HEIGHT}
              className="block h-auto w-full"
            />}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-2 right-1 w-1.5 rounded-full bg-black/15">
            <div
              className="absolute h-1/2 w-full rounded-full bg-[#1F4B43]/65 ring-1 ring-white/70"
              style={{ top: `${scrollProgress * 50}%` }}
            />
          </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 rounded-b-xl border-t border-[#EAE1D3] text-center text-sm font-semibold text-[#1F4B43]">
            <Link to={detailPath} onClick={dismiss} className="flex min-h-11 items-center justify-center rounded-bl-xl px-2 py-3 hover:bg-[#F5F2EA]">
              자세히 보기
            </Link>
            {post.attachmentUpload && <a
              href={mediaUrl(post.attachmentUpload)}
              className="flex min-h-11 items-center justify-center rounded-br-xl border-l border-[#EAE1D3] px-2 py-3 hover:bg-[#F5F2EA]"
            >
              위임장 내려받기
            </a>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
