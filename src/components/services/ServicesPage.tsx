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
 * Infinite 3D cylindrical Services scroll index (exact auge-xp.com 9:06 AM scroll physics):
 * - Clean open left side with mirrored parenthesized index arc (001)..(007)
 * - Centered floating vertical filmstrip image whose top & bottom edges bow cleanly
 *   rainbow (∩) when scrolling down, bowl (∪) when scrolling up, flat at rest
 * - Scroll-linked curved Dusk Blue <-> Azure Mist background band flattening at rest
 * - Right-side orbital titles curving inward above & below the image frame
 * - Silky inertia with gentle magnetic detent snap onto each integer service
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
  const stageClipPathRef = useRef<SVGPathElement>(null);

  const slideRefs = useRef<(HTMLImageElement | null)[]>([]);
  const lightTitleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const darkTitleRefs = useRef<(HTMLDivElement | null)[]>([]);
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
    targetPosRef.current = Math.round(current + delta);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const darkBand = darkBandPathRef.current;
    const darkClip = darkClipPathRef.current;
    const stageClip = stageClipPathRef.current;
    if (!root || !darkBand || !darkClip || !stageClip) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let dragging = false;
    let dragStartY = 0;
    let dragStartTarget = 0;
    let snapTimer: number | null = null;
    let bowCurrent = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const setWavePath = (d: string) => {
      darkBand.setAttribute("d", d);
      darkClip.setAttribute("d", d);
    };

    const scheduleSnap = (delayMs = 170) => {
      if (snapTimer !== null) window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        if (!dragging) {
          targetPosRef.current = Math.round(targetPosRef.current);
        }
        snapTimer = null;
      }, delayMs);
    };

    const onWheel = (event: WheelEvent) => {
      if (menuOpenRef.current) return;
      event.preventDefault();
      targetPosRef.current += event.deltaY * 0.0046;
      scheduleSnap(170);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, .ap-morph-menu")
      ) {
        return;
      }
      if (snapTimer !== null) {
        window.clearTimeout(snapTimer);
        snapTimer = null;
      }
      dragging = true;
      dragStartY = event.clientY;
      dragStartTarget = targetPosRef.current;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      targetPosRef.current =
        dragStartTarget - (event.clientY - dragStartY) * 0.0056;
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      scheduleSnap(60);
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
      const lerp = reducedMotion ? 1 : 1 - Math.exp(-6.8 * dt);
      currentPosRef.current += diff * lerp;

      const pos = currentPosRef.current;
      const nearest = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
      if (nearest !== lastActiveRef.current) {
        lastActiveRef.current = nearest;
        setActiveIndex(nearest);
      }

      // Smooth velocity-driven bow (0 = flat at rest, >0 = ∩ rainbow down, <0 = ∪ bowl up)
      const targetBow = reducedMotion
        ? 0
        : Math.max(-0.075, Math.min(0.075, diff * 0.095));
      bowCurrent += (targetBow - bowCurrent) * (1 - Math.exp(-10 * dt));

      // 1. Live curved SVG barrel clip kept strictly inside [0..1] (Safari-proof!)
      // bow > 0 (scrolling down) => ∩ rainbow arch; bow < 0 (scrolling up) => ∪ bowl
      const b = Math.min(0.085, Math.abs(bowCurrent));
      const dStage =
        bowCurrent >= 0
          ? `M0 ${(b * 1.15).toFixed(4)} Q0.5 ${(-b * 1.15).toFixed(4)} 1 ${(b * 1.15).toFixed(4)} L1 1 Q0.5 ${(1 - b * 2.3).toFixed(4)} 0 1 Z`
          : `M0 0 Q0.5 ${(b * 2.3).toFixed(4)} 1 0 L1 ${(1 - b * 1.15).toFixed(4)} Q0.5 ${(1 + b * 1.15).toFixed(4)} 0 ${(1 - b * 1.15).toFixed(4)} Z`;
      stageClip.setAttribute("d", dStage);

      // 2. Scroll-linked Dusk Blue background band (matches 9:06 AM: solid flat split at rest,
      // bows cleanly in exact sync with the image while scrolling!)
      // Half-cycle: services 0..3 live on Azure Mist, services 4..6 (wrapping) sit on Dusk Blue
      // so the wave edge glides smoothly up & down directly behind the text wheel.
      const bandCenter = wrapSigned(5 - pos, TOTAL); // 0 = Dusk Blue centered full-screen
      const halfSpan = 1.65;
      const stepPerItem = 0.24; // visual vertical spacing in viewport-height units
      const topY = 0.5 + (bandCenter - halfSpan) * stepPerItem;
      const botY = 0.5 + (bandCenter + halfSpan) * stepPerItem;
      const bgBow = bowCurrent * 0.95;

      const dPath = `M0 ${topY.toFixed(4)} Q0.5 ${(topY - bgBow).toFixed(4)} 1 ${topY.toFixed(4)} L1 ${botY.toFixed(4)} Q0.5 ${(botY - bgBow).toFixed(4)} 0 ${botY.toFixed(4)} Z`;
      setWavePath(dPath);

      root.classList.toggle("is-top-dark", topY <= 0.08 && botY >= 0.08);
      root.classList.toggle("is-bottom-dark", topY <= 0.94 && botY >= 0.94);

      const vpH = window.innerHeight;
      const mobile = window.innerWidth <= 820;

      for (let i = 0; i < TOTAL; i++) {
        const off = wrapSigned(i - pos, TOTAL); // -3.5 .. +3.5
        const abs = Math.abs(off);

        // Center vertical filmstrip image slide
        const slide = slideRefs.current[i];
        if (slide) {
          if (abs > 1.5) {
            slide.style.opacity = "0";
            slide.style.transform = `translate3d(0, ${off > 0 ? 120 : -120}%, 0)`;
          } else {
            slide.style.opacity = "1";
            slide.style.transform = `translate3d(0, ${(off * 100).toFixed(2)}%, 0)`;
          }
        }

        // Right-side orbital titles: active pushed right beside image edge;
        // neighbors curve sharply inward above/below the image (matches 00:00.000!)
        const ty = mobile
          ? off * 46
          : off * Math.min(98, vpH * 0.122);
        const arcX = mobile ? 0 : Math.pow(abs, 1.45) * -42;
        const scale = Math.max(0.56, 1.0 - abs * 0.13);
        const scaleY = Math.max(0.68, 1 - abs * 0.09);
        const opacity = Math.max(0, 1 - Math.max(0, abs - 2.3) * 0.45);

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

        // Mirror left-side parenthesized index arc: (001) .. (007)
        const idxArcX = Math.pow(abs, 1.45) * 42;
        const idxTransform = `translate3d(${idxArcX.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${Math.max(0.76, 1 - abs * 0.08).toFixed(3)})`;
        const idxOpacity = Math.max(0, 0.88 - Math.max(0, abs - 2.2) * 0.4);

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
      if (snapTimer !== null) window.clearTimeout(snapTimer);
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
    titleArr: React.MutableRefObject<(HTMLDivElement | null)[]>,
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
          {`(00${idx + 1})`}
        </span>
        <div
          ref={(el) => {
            titleArr.current[idx] = el;
          }}
          className={`ap-srv-title-item ${activeIndex === idx ? "is-active" : ""}`}
        >
          <span className="ap-srv-title-text">{item.title}</span>
          <span className="ap-srv-title-cat">{item.category}</span>
        </div>
      </div>
    ));

  return (
    <main
      ref={rootRef}
      className="ap-srv"
      aria-label="Ayush Pharma & Engineering — Services Index"
    >
      {/* Hidden SVG clip path for curved rainbow/bowl warp on the centered image frame */}
      <svg className="ap-srv-stage-svg" aria-hidden="true">
        <defs>
          <clipPath id="apSrvStageCurve" clipPathUnits="objectBoundingBox">
            <path
              ref={stageClipPathRef}
              d="M0 0 Q0.5 0 1 0 L1 1 Q0.5 1 0 1 Z"
            />
          </clipPath>
        </defs>
      </svg>

      {/* Scroll-linked curved Dusk Blue background band */}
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

      {/* Centered floating vertical filmstrip image drum */}
      <div className="ap-srv-stage-wrap">
        <div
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
        </div>
      </div>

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
        cardSelector=".ap-srv-stage-wrap"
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
