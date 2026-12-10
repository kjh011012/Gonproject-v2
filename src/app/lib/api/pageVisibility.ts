import type { ManagedPagePath } from "../../data/pageVisibility";
import { PHASE1_API_BASE_URL, requestJson } from "./client";

export const pageVisibilityApi = {
  visiblePages: () => requestJson<ManagedPagePath[]>("/public/page-visibility", {}, PHASE1_API_BASE_URL),
  update: (path: ManagedPagePath, hidden: boolean) => requestJson<null>(
    "/admin/page-visibility",
    { method: "PATCH", body: JSON.stringify({ path, hidden }) },
    PHASE1_API_BASE_URL,
  ),
};
