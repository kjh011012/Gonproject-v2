import { useId } from "react";
import logo from "../../assets/gondolbom-logo-gradient.png";
import "./NavbarBrand.css";

const strokes = [
  ["M 425 548 C 350 503 285 429 329 384 S 398 365 430 390 C 489 329 555 390 550 437 S 510 545 430 592 Q 320 656 205 565", 115, 0, 1150],
  ["M 240 27 C 50 115 -10 300 27 445 Q 58 535 205 565", 110, 750, 1000],
  ["M 165 490 C 72 350 155 215 194 162 Q 224 32 346 32 Q 474 30 568 167 Q 599 220 541 220 Q 391 65 235 174", 120, 850, 1250],
  ["M 22 490 Q 146 729 340 716 Q 472 708 520 584", 115, 1150, 1000],
  ["M 540 357 L 619 357 Q 704 360 635 518 Q 575 654 448 722", 120, 1200, 1000],
] as const;

export function NavbarBrand({ onDarkBackground = false }: { onDarkBackground?: boolean }) {
  const maskId = useId();

  return (
    <span className={onDarkBackground ? "navbar-brand navbar-brand--on-dark" : "navbar-brand"} aria-hidden="true">
      <svg className="navbar-brand__symbol" viewBox="0 0 700 740" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="700" height="740">
            <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
              {strokes.map(([path, width, delay, duration]) => (
                <path
                  key={path}
                  d={path}
                  strokeWidth={width}
                  pathLength={1}
                  className="navbar-brand__stroke"
                  style={{ animationDelay: `${delay}ms`, animationDuration: `${duration}ms` }}
                />
              ))}
            </g>
            <rect className="navbar-brand__reveal" width="700" height="740" fill="white" />
          </mask>
        </defs>
        <image href={logo} width="2047" height="740" mask={`url(#${maskId})`} />
      </svg>
      <span className="navbar-brand__label">
        <span>(가칭)G<span className="navbar-brand__on">온</span>돌봄</span>{" "}
        <span className="navbar-brand__org">의료복지사회적협동조합</span>
      </span>
    </span>
  );
}
