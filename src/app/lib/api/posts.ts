import { PHASE1_API_BASE_URL, requestJson } from "./client";

export type Board = "notices" | "events" | "media-docs" | "coop-stories";
export type PostKind = "general" | "video";
export type PostSearchField = "title" | "author";
export type PostStatus = "draft" | "published" | "scheduled" | "hidden" | "archived";

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  draft: "초안", published: "게시", scheduled: "예약", hidden: "숨김", archived: "보관",
};

export const POST_CATEGORIES: Record<Board, string[]> = {
  notices: ["공지사항"],
  events: ["우리의 활동"],
  "media-docs": ["언론보도"],
  "coop-stories": ["조합 소식", "운영 보고", "칼럼"],
};

export interface PostLink {
  id: number;
  title: string;
}

export interface Post {
  prev?: PostLink | null;
  next?: PostLink | null;
  id: number;
  board: Board;
  title: string;
  summaryNormal: string;
  summarySenior: string;
  contentNormal?: string;
  contentSenior?: string;
  kind: PostKind;
  category: string;
  isPinned: boolean;
  coverUrl: string;
  coverUpload: string | null;
  attachmentUpload: string | null;
  extraImage: string | null;
  coverImages?: string[];
  bodyImages?: string[];
  videoId: string;
  source: string;
  authorName?: string;
  externalUrl: string;
  reportDate: string | null;
  eventDate: string | null;
  eventTime: string;
  location: string;
  recruitStatus: "모집중" | "마감" | "안내만";
  createdAt: string;
  publishedAt: string | null;
  viewCount: number;
}

export interface AdminPost extends Post {
  status: PostStatus;
  updatedAt: string;
  showOnHome: boolean;
  homeOrder: number;
  scheduledFor: string | null;
}

export interface PostForm {
  title: string;
  content_normal: string;
  kind: PostKind;
  category: string;
  status: PostStatus;
  scheduled_for: string | null;
  is_pinned: boolean;
  show_on_home: boolean;
  home_order: number;
  cover_url: string;
  cover_images: string[];
  attachment_upload: string | null;
  body_images: string[];
  video_id: string;
  source: string;
  external_url: string;
  report_date: string | null;
  event_date: string | null;
  event_time: string;
  location: string;
  recruit_status: Post["recruitStatus"];
}

export function postForm(board: Board, item?: AdminPost): PostForm {
  return {
    title: item?.title ?? "",
    content_normal: item?.contentNormal || item?.summaryNormal || "",
    kind: item?.kind ?? "general",
    category: item && POST_CATEGORIES[board].includes(item.category) ? item.category : POST_CATEGORIES[board][0],
    status: item?.status ?? "draft",
    scheduled_for: item?.scheduledFor ?? null,
    is_pinned: item?.isPinned ?? false,
    show_on_home: item?.showOnHome ?? false,
    home_order: item?.homeOrder ?? 0,
    cover_url: item?.coverUrl ?? "",
    cover_images: item?.coverImages ?? (item?.coverUpload ? [item.coverUpload] : []),
    attachment_upload: item?.attachmentUpload ?? null,
    body_images: item?.bodyImages ?? (item?.extraImage ? [item.extraImage] : []),
    video_id: item?.videoId ?? "",
    source: item?.source ?? "",
    external_url: item?.externalUrl ?? "",
    report_date: item?.reportDate ?? null,
    event_date: item?.eventDate ?? null,
    event_time: item?.eventTime ?? "",
    location: item?.location ?? "",
    recruit_status: item?.recruitStatus ?? "안내만",
  };
}

function request<T>(path: string, method = "GET", body?: BodyInit, headers?: HeadersInit) {
  return requestJson<T>(path, { method, body, headers }, PHASE1_API_BASE_URL);
}

function query(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  return `?${search}`;
}

export const adminSession = {
  login: (email: string, password: string, otpCode?: string) =>
    request("/admin/auth/login", "POST", JSON.stringify({ email, password, otp_code: otpCode })),
  me: () => request<{ id: number; name: string; roles: string[]; superadmin?: boolean; menu_actions?: Record<string, string[]> }>("/admin/auth/me"),
  logout: () => request("/admin/auth/logout", "POST"),
};

export const postApi = {
  adminList: (board: Board, params: { page: number; pageSize?: number; q: string; status?: string; month?: string }) =>
    request<AdminPost[]>(`/admin/${board}${query(params)}`),
  adminDetail: (board: Board, id: number) => request<AdminPost>(`/admin/${board}/${id}`),
  save: (board: Board, form: PostForm, id?: number) =>
    request<AdminPost>(`/admin/${board}${id ? `/${id}` : ""}`, id ? "PATCH" : "POST", JSON.stringify(form)),
  remove: (board: Board, id: number) => request(`/admin/${board}/${id}`, "DELETE"),
  upload: (file: File, kind: "image" | "attachment") =>
    request<{ id: string }>(`/admin/uploads${query({ kind, filename: file.name })}`, "POST", file,
      { "Content-Type": file.type || "application/octet-stream" }),
  publicList: (board: Board, params: { page?: number; pageSize?: number; q?: string; searchField?: PostSearchField; kind?: PostKind; category?: string; home?: boolean }) =>
    request<Post[]>(`/public/${board}${query(params)}`),
  publicDetail: (board: Board, id: number) => request<Post>(`/public/${board}/${id}`),
  view: (board: Board, id: number) => request<{ viewCount: number }>(`/public/${board}/${id}/view`, "POST"),
};

export function mediaUrl(id: string, admin = false) {
  return `${PHASE1_API_BASE_URL}/${admin ? "admin" : "public"}/uploads/${id}`;
}

export function postImage(item: Post, admin = false) {
  const cover = item.coverImages?.[0] || item.coverUpload;
  if (cover) return mediaUrl(cover, admin);
  return item.coverUrl || (item.kind === "video" && item.videoId ? `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg` : "");
}

export function postDate(item: Post) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(item.createdAt));
}
