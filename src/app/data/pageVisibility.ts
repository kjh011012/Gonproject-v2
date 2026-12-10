export const PAGE_VISIBILITY_GROUPS = [
  {
    label: "조합소개",
    parent: "/about",
    pages: [
      { path: "/about/history", label: "연혁" },
      { path: "/about/organization", label: "조직도" },
      { path: "/about/people", label: "함께하는 사람들" },
    ],
  },
  {
    label: "사업소 안내",
    parent: "/services",
    pages: [
      { path: "/services/clinic", label: "OO의원" },
      { path: "/services/homecare", label: "OO재택의료센터" },
      { path: "/services/nursing", label: "OO가정간호센터" },
    ],
  },
] as const;

export type ManagedPagePath = (typeof PAGE_VISIBILITY_GROUPS)[number]["pages"][number]["path"];

export function normalizePagePath(path: string) {
  try {
    path = decodeURI(path);
  } catch {
    // Keep malformed escapes intact, as the router does.
  }
  return path.toLowerCase().replace(/\/+$/, "");
}

export function managedPageGroup(path: string) {
  return PAGE_VISIBILITY_GROUPS.find(({ pages }) => pages.some((page) => page.path === path));
}
