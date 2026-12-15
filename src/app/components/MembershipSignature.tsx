import { useRef, useState, type PointerEvent } from "react";

export function MembershipSignature({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  const stroke = useRef<{ pointer: number; path: string; last: string } | null>(null);
  const [preview, setPreview] = useState("");

  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(420, (event.clientX - rect.left) * 420 / rect.width)));
    const y = Math.round(Math.max(0, Math.min(140, (event.clientY - rect.top) * 140 / rect.height)));
    return `${x} ${y}`;
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || stroke.current) return;
    const last = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { pointer: event.pointerId, path: `M ${last}`, last };
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = stroke.current;
    if (active?.pointer !== event.pointerId) return;
    const next = point(event);
    if (next === active.last || value.length + active.path.length + 12 > 20_000) return;
    active.path += ` L ${next}`;
    active.last = next;
    setPreview(active.path);
  }

  function finish(event: PointerEvent<SVGSVGElement>) {
    const active = stroke.current;
    if (active?.pointer !== event.pointerId) return;
    stroke.current = null;
    setPreview("");
    if (active.path.includes(" L ")) onChange(value ? `${value} ${active.path}` : active.path);
  }

  return <div className="membership-signature">
    <svg
      viewBox="0 0 420 140"
      preserveAspectRatio="none"
      role="img"
      aria-label="손글씨 서명란"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onLostPointerCapture={finish}
    >
      <path d={`${value} ${preview}`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <div>
      <p>손가락이나 마우스로 서명해 주세요.</p>
      <button type="button" className="membership-button membership-button-secondary" disabled={!value} onClick={() => onChange("")}>다시 쓰기</button>
    </div>
  </div>;
}
