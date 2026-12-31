import { useCallback, useEffect, useRef, useState } from "react";

import { SHOWCASE_SERVICES } from "../../data/services";
import { CustomCursor } from "../cursor/CustomCursor";
import { MorphMenu } from "../menu/MorphMenu";
import "./ServicesPage.css";

interface ServicesPageProps {
  /** Initial active service index (0..6) when jumped from a home carousel card. */
  initialIndex?: number;
  /** Navigate back to home (or trigger transition). */
  onGoHome: () => void;
}

const TOTAL = SHOWCASE_SERVICES.length;

function wrapSigned(offset: number, length: number): number {
  let o = ((offset % length) + length) % length;
  if (o > length / 2) o -= length;
  return o;
}

/**
 * Infinite 3D cylindrical Services index (matches auge-xp.com 8:57 AM reference):
 * - Alternating full-bleed Azure Mist <-> Dusk Blue curved SVG wave bands
 * - Dual synced ink planes clipped cleanly along the exact live wave arc
 * - Left-edge curved thumbnail filmstrip
 * - Centered floating vertical filmstrip image drum with velocity tilt
 * - Right-side 3D perspective cylindrical title wheel + left monospace indices (001..007)
 */
export function ServicesPage({
  initialIndex = 0,
  onGoHome,
}: ServicesPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  const rootRef = useRef<HTMLDivElement>(null);
  const darkBandPathRef = useRef<SVGPathElement>(null);
  const darkClipPathRef = useRef<SVGPathElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const slideRefs = useRef<(HTMLImageElement | null)[]>([]);
  const lightTitleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkTitleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lightIdxRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkIdxRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hitRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const targetPosRef = useRef(initialIndex);
  const currentPosRef = useRef(initialIndex);
  const menuOpenRef = useRef(false);
  const lastActiveRef = useRef(initialIndex);

  menuOpenRef.current = menuOpen;

  const scrollToService = useCallback((targetServiceIdx: number) => {
    const current = targetPosRef.current;
    const baseWrapped = ((current % TOTAL) + TOTAL) % TOTAL;
    const delta = wrapSigned(targetServiceIdx - baseWrapped, TOTAL);
    targetPosRef.current = current + delta;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const darkBand = darkBandPathRef.current;
    const darkClip = darkClipPathRef.current;
    if (!root || !darkBand || !darkClip) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let dragging = false;
    let dragStartY = 0;
    let dragStartTarget = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const setWavePath = (d: string) => {
      darkBand.setAttribute("d", d);
      darkClip.setAttribute("d", d);
    };

    const onWheel = (event: WheelEvent) => {
      if (menuOpenRef.current) return;
      event.preventDefault();
      targetPosRef.current += event.deltaY * 0.0042;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, .ap-morph-menu")
      ) {
        return;
      }
      dragging = true;
      dragStartY = event.clientY;
      dragStartTarget = targetPosRef.current;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      targetPosRef.current =
        dragStartTarget - (event.clientY - dragStartY) * 0.0052;
    };

    const onPointerUp = () => {
      dragging = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (menuOpenRef.current) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        targetPosRef.current = Math.round(targetPosRef.current) + 1;
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        targetPosRef.current = Math.round(targetPosRef.current) - 1;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const diff = targetPosRef.current - currentPosRef.current;
      const lerp = reducedMotion ? 1 : 1 - Math.exp(-8.5 * dt);
      currentPosRef.current += diff * lerp;

      const pos = currentPosRef.current;
      const nearest = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
      if (nearest !== lastActiveRef.current) {
        lastActiveRef.current = nearest;
        setActiveIndex(nearest);
      }

      // Compute alternating curved Dusk Blue background band (even = Azure Mist, odd = Dusk Blue)
      // Each service spans 1.0 unit of height, mapped across the full viewport height (y: 0 -> 1)
      const frac = ((pos % 2) + 2) % 2; // 0 -> 2 cycle (0 = light, 1 = dark)
      const vel = Math.max(-1, Math.min(1, diff * 1.4));
      const bow = reducedMotion ? 0 : 0.065 + Math.abs(vel) * 0.04;

      // Build curved dark band region inside [0..1] normalized SVG coordinates
      let topY = 0;
      let botY = 0;
      if (frac < 1) {
        // Dark band sits BELOW the light band, rising upward as frac -> 1
        topY = 1 - frac;
        botY = 1.25;
      } else {
        // Dark band sits AT TOP/CENTER, peeling upward as frac -> 2
        topY = -0.25;
        botY = 2 - frac;
      }

      const dPath = `M0 ${topY.toFixed(4)} Q0.5 ${(topY - bow).toFixed(4)} 1 ${topY.toFixed(4)} L1 ${botY.toFixed(4)} Q0.5 ${(botY + bow).toFixed(4)} 0 ${botY.toFixed(4)} Z`;
      setWavePath(dPath);

      // Update top-right logo & bottom bar contrast based on wave coverage
      root.classList.toggle("is-top-dark", topY <= 0.08 && botY >= 0.08);
      root.classList.toggle("is-bottom-dark", topY <= 0.94 && botY >= 0.94);

      // Subtle scroll-velocity perspective bow on the centered floating image frame
      if (stageRef.current && !reducedMotion) {
        const rx = Math.max(-12, Math.min(12, diff * 11));
        const sc = 1 - Math.min(0.045, Math.abs(diff) * 0.03);
        stageRef.current.style.transform = `perspective(960px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      }

      const vpH = window.innerHeight;
      const mobile = window.innerWidth <= 820;

      for (let i = 0; i < TOTAL; i++) {
        const off = wrapSigned(i - pos, TOTAL); // -3.5 .. +3.5
        const abs = Math.abs(off);

        // 1. Center vertical filmstrip image slide
        const slide = slideRefs.current[i];
        if (slide) {
          if (abs > 1.6) {
            slide.style.opacity = "0";
            slide.style.transform = `translate3d(0, ${off > 0 ? 120 : -120}%, 0)`;
          } else {
            slide.style.opacity = "1";
            slide.style.transform = `translate3d(0, ${(off * 100).toFixed(2)}%, 0)`;
          }
        }

        // 2. Left-edge curved thumbnail filmstrip
        const thumb = thumbRefs.current[i];
        if (thumb && !mobile) {
          const ty = off * Math.min(118, vpH * 0.145);
          const tx = abs * abs * 7.5;
          const rot = off * -5.2;
          const sc = Math.max(0.68, 1.06 - abs * 0.1);
          thumb.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
          thumb.style.opacity = String(Math.max(0.28, 1 - abs * 0.18));
        }

        // 3. Right-side 3D cylindrical title wheel (curves cleanly leftward away from center!)
        const ty = mobile
          ? off * 46
          : off * Math.min(104, vpH * 0.128);
        const arcX = mobile ? 0 : abs * abs * -18;
        const scale = Math.max(0.46, 1.08 - abs * 0.2);
        const scaleY = Math.max(0.55, 1 - abs * 0.13);
        const opacity = Math.max(0, 1 - Math.max(0, abs - 1.2) * 0.36);

        const titleTransform = mobile
          ? `translate3d(-50%, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}, ${scaleY.toFixed(3)})`
          : `translate3d(${arcX.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}, ${scaleY.toFixed(3)})`;

        const lightT = lightTitleRefs.current[i];
        const darkT = darkTitleRefs.current[i];
        const hitT = hitRefs.current[i];
        if (lightT) {
          lightT.style.transform = titleTransform;
          lightT.style.opacity = opacity.toFixed(3);
        }
        if (darkT) {
          darkT.style.transform = titleTransform;
          darkT.style.opacity = opacity.toFixed(3);
        }
        if (hitT) {
          hitT.style.transform = titleTransform;
          hitT.style.pointerEvents = abs < 3.1 ? "auto" : "none";
        }

        // 4. Mirror left-side monospace index wheel (001 .. 007)
        const idxArcX = abs * abs * 18;
        const idxTransform = `translate3d(${idxArcX.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${Math.max(0.68, 1 - abs * 0.1).toFixed(3)})`;
        const idxOpacity = Math.max(0, 0.85 - Math.max(0, abs - 1.2) * 0.28);

        const lightI = lightIdxRefs.current[i];
        const darkI = darkIdxRefs.current[i];
        if (lightI) {
          lightI.style.transform = idxTransform;
          lightI.style.opacity = idxOpacity.toFixed(3);
        }
        if (darkI) {
          darkI.style.transform = idxTransform;
          darkI.style.opacity = idxOpacity.toFixed(3);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const currentService = SHOWCASE_SERVICES[activeIndex] ?? SHOWCASE_SERVICES[0];

  const renderWheelText = (
    titleArr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
    idxArr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
  ) =>
    SHOWCASE_SERVICES.map((item, idx) => (
      <div key={item.id}>
        <span
          ref={(el) => {
            idxArr.current[idx] = el;
          }}
          className="ap-srv-index"
        >
          {`00${idx + 1}`}
        </span>
        <span
          ref={(el) => {
            titleArr.current[idx] = el;
          }}
          className="ap-srv-title-btn"
        >
          {item.title}
        </span>
      </div>
    ));

  return (
    <main
      ref={rootRef}
      className="ap-srv"
      aria-label="Ayush Pharma & Engineering — Services Index"
    >
      {/* Dynamic curved alternating Dusk Blue background wave */}
      <svg
        className="ap-srv-bg-svg"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="apSrvWaveClip" clipPathUnits="objectBoundingBox">
            <path ref={darkClipPathRef} d="M0 1 Q0.5 1 1 1 L1 1 L0 1 Z" />
          </clipPath>
        </defs>
        <path
          ref={darkBandPathRef}
          fill="#26538d"
          d="M0 1 Q0.5 1 1 1 L1 1 L0 1 Z"
        />
      </svg>

      {/* Dual synced ink planes cleanly switched along the live curved arc */}
      <div className="ap-srv-plane ap-srv-plane--light" aria-hidden="true">
        {renderWheelText(lightTitleRefs, lightIdxRefs)}
      </div>
      <div className="ap-srv-plane ap-srv-plane--dark" aria-hidden="true">
        {renderWheelText(darkTitleRefs, darkIdxRefs)}
      </div>

      {/* Clickable hit targets for the 3D title wheel */}
      <div className="ap-srv-hits">
        {SHOWCASE_SERVICES.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              hitRefs.current[idx] = el;
            }}
            type="button"
            className="ap-srv-hit"
            onClick={() => scrollToService(idx)}
            aria-label={`Focus service ${item.id}: ${item.title}`}
          >
            {item.title}
          </button>
        ))}
      </div>

      {/* Top-right AP mark returns home through curved transition */}
      <button
        type="button"
        className="ap-srv-corner"
        onClick={onGoHome}
        aria-label="Back to home"
        title="Home"
      >
        <span className="ap-srv-corner-mask" aria-hidden="true" />
      </button>

      {/* Left-edge curved thumbnail filmstrip */}
      <div className="ap-srv-thumbs" aria-hidden="true">
        {SHOWCASE_SERVICES.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              thumbRefs.current[idx] = el;
            }}
            type="button"
            className="ap-srv-thumb"
            onClick={() => scrollToService(idx)}
            tabIndex={-1}
          >
            <img src={item.image} alt="" draggable={false} />
          </button>
        ))}
      </div>

      {/* Centered floating vertical filmstrip image drum */}
      <div className="ap-srv-stage-wrap">
        <div
          ref={stageRef}
          className="ap-srv-stage"
          role="region"
          aria-label={`Active service: ${currentService.title}`}
        >
          {SHOWCASE_SERVICES.map((item, idx) => (
            <img
              key={item.id}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className="ap-srv-slide"
              src={item.image}
              alt={item.alt}
              draggable={false}
            />
          ))}
          <span className="ap-srv-stage-meta">{currentService.category}</span>
        </div>
      </div>

      {/* Reused Morphing Menu & Custom Cursor */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "about") onGoHome();
        }}
      />

      <CustomCursor
        badgeText="Enquire"
        cardSelector=".ap-srv-stage"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen}
      />

      {/* Minimal Bottom Bar + scroll hint */}
      <span className="ap-srv-hint">Scroll to explore</span>
      <footer className="ap-srv-bar">
        <div className="ap-srv-bar-group">
          <span>© 2026</span>
          <span className="ap-hide-mobile">—</span>
          <span className="ap-hide-mobile">ISO 9001:2015</span>
          <span>|</span>
          <a href="tel:+919370111116">+91 93701 11116</a>
        </div>

        <div className="ap-srv-bar-group">
          <a href="mailto:info@ayushpharmaeng.com">Email</a>
          <span>|</span>
          <span>Chhatrapati Sambhaji Nagar</span>
        </div>
      </footer>
    </main>
  );
}

export default ServicesPage;
