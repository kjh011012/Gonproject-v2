import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface DetailPanelProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
  actions?: React.ReactNode;
  keyboardDialog?: boolean;
}

/**
 * 고정 오버레이 디테일 패널 — 메인 영역 위에 오른쪽에서 슬라이드 인
 * 메인 콘텐츠 레이아웃을 전혀 건드리지 않음
 */
export function AdminDetailPanel({ title, onClose, children, width, actions, keyboardDialog = false }: DetailPanelProps) {
  const previousFocus = useRef<HTMLElement | null>(null);
  /* Escape 키로 닫기 */
  useEffect(() => {
    if (keyboardDialog) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [keyboardDialog, onClose]);

  const panel = "relative w-full sm:w-[420px] md:w-[460px] max-w-full bg-white shadow-2xl pointer-events-auto flex flex-col animate-in slide-in-from-right duration-200";
  const heading = "text-sm text-[#111827] truncate pr-3 font-bold";
  const body = <>
    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
      {keyboardDialog ? <Dialog.Title className={heading}>{title}</Dialog.Title> : <h3 className={heading}>{title}</h3>}
      <div className="flex items-center gap-2 shrink-0">
        {actions}
        <button type="button" onClick={onClose} aria-label="닫기" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer transition-colors">
          <X size={18} />
        </button>
      </div>
    </div>
    <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">{children}</div>
  </>;
  if (keyboardDialog) {
    return <Dialog.Root open onOpenChange={(value) => { if (!value) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
        <Dialog.Content aria-describedby={undefined}
          onOpenAutoFocus={() => { previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
          onCloseAutoFocus={(event) => {
            if (previousFocus.current?.isConnected) {
              event.preventDefault();
              previousFocus.current.focus();
            }
          }} className={`!fixed inset-y-0 right-0 z-50 ${panel}`}>
          {body}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>;
  }
  return <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
    <div className="absolute inset-0 bg-black/20 pointer-events-auto" onClick={onClose} />
    <div className={panel}>{body}</div>
  </div>;
}

// Reusable field display row
export function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-[#9CA3AF] mb-1.5" style={{ fontWeight: 600 }}>{label}</label>
      {children}
    </div>
  );
}

// Tabs for detail panel
export function DetailTabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return (
    <div className="flex gap-1 border-b border-gray-100 -mx-5 px-5">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`px-3 py-2.5 text-xs cursor-pointer border-b-2 transition-colors ${
            active === t
              ? "border-[#1F6B78] text-[#1F6B78]"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
          style={{ fontWeight: active === t ? 600 : 400 }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
