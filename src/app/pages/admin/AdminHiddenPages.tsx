import { useAdminAction } from "../../components/layouts/AdminLayout";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLargeMode } from "../../components/layouts/AdminLayout";
import { Switch } from "../../components/ui/switch";
import { PAGE_VISIBILITY_GROUPS, type ManagedPagePath } from "../../data/pageVisibility";
import { pageVisibilityApi } from "../../lib/api/pageVisibility";

export function AdminHiddenPages() {
  const canUpdate = useAdminAction("/admin/hidden-pages", "update");
  const { isLarge } = useLargeMode();
  const [visiblePages, setVisiblePages] = useState<ManagedPagePath[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState<ManagedPagePath | null>(null);

  useEffect(() => {
    let active = true;
    pageVisibilityApi.visiblePages().then(({ data }) => {
      if (active) setVisiblePages(data);
    }).catch((error: Error) => {
      if (active) setLoadError(error.message);
    });
    return () => { active = false; };
  }, [attempt]);

  async function updateVisibility(path: ManagedPagePath, label: string, hidden: boolean) {
    setSaving(path);
    try {
      await pageVisibilityApi.update(path, hidden);
      setVisiblePages((pages) => hidden ? pages.filter((page) => page !== path) : [...pages, path]);
      toast.success(`${label} 페이지를 ${hidden ? "숨겼습니다" : "공개했습니다"}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "설정을 저장하지 못했습니다.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className={`max-w-3xl space-y-5 ${isLarge ? "text-base" : "text-sm"}`}>
      <header>
        <h1 className={`${isLarge ? "text-xl" : "text-lg"} font-bold text-[#111827]`}>숨김 페이지</h1>
        <p className="mt-1 text-gray-600">숨김을 켜면 홈페이지 메뉴와 바로가기에서 페이지가 사라집니다. 끄면 다시 공개됩니다.</p>
      </header>

      {loadError && (
        <div className="space-y-2 rounded-xl bg-white p-5 shadow-sm">
          <p role="alert" className="text-red-700">{loadError}</p>
          <button type="button" className="font-semibold text-[#1F6B78] underline" onClick={() => {
            setLoadError("");
            setAttempt((value) => value + 1);
          }}>다시 시도</button>
        </div>
      )}
      {!visiblePages && !loadError && <p role="status" className="text-gray-600">공개 상태를 불러오는 중…</p>}
      {visiblePages && PAGE_VISIBILITY_GROUPS.map(({ label, pages }) => (
        <section key={label} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="bg-gray-50 px-5 py-3 font-semibold text-gray-900">{label}</h2>
          <ul className="divide-y divide-gray-100">
            {pages.map(({ path, label: pageLabel }) => {
              const hidden = !visiblePages.includes(path);
              return (
                <li key={path} className="flex items-center justify-between gap-4 px-5 py-4">
                  <span className="font-medium text-gray-900">{pageLabel}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={hidden ? "text-gray-600" : "font-medium text-[#1F6B78]"}>
                      {saving === path ? "저장 중…" : hidden ? "숨김" : "공개"}
                    </span>
                    {canUpdate && <Switch
                      aria-label={`${pageLabel} 숨김`}
                      checked={hidden}
                      disabled={saving !== null}
                      className="data-[state=checked]:bg-[#1F6B78]"
                      onCheckedChange={(checked) => void updateVisibility(path, pageLabel, checked)}
                    />}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
