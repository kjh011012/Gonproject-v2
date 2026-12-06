import { Eye } from "lucide-react";

export function PostViews({ count }: { count: number }) {
  return <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
    <Eye size={12} aria-hidden="true" />
    <span className="sr-only">조회수 </span>{count.toLocaleString("ko-KR")}
  </span>;
}
