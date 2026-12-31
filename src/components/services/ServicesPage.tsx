import { useCallback, useEffect, useRef, useState } from "react";

import { SHOWCASE_SERVICES } from "../../data/services";
import { startScramble } from "../../utils/scramble";
import { CornerLogo } from "../brand/CornerLogo";
import { CustomCursor } from "../cursor/CustomCursor";
import { MorphMenu } from "../menu/MorphMenu";
import "./ServicesPage.css";

interface ServicesPageProps {
  /** Initial active service index (0..6) when jumped from a home carousel card. */
  initialIndex?: number;
  /** Flips true right as the preloader / transition wave starts peeling upward. */
  revealed?: boolean;
  /** Navigate back to home (or trigger transition). */
  onGoHome: () => void;
  /** Navigate to about page via curved wave transition. */
  onOpenAbout: () => void;
}

const TOTAL = SHOWCASE_SERVICES.length;
const LANDING_OFFSET = -3.1;
const LANDING_DURATION_MS = 2150;
const IDLE_DELAY_MS = 3400;
const AUTO_STEP_DURATION_MS = 1180;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function wrapSigned(offset: number, length: number): number {
  let o = ((offset % length) + length) % length;
  if (o > length / 2) o -= length;
  return o;
}

/** Cubic smoothstep easing (zero kink at both start and end). */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Splits each title on the last space into 2 balanced stacked uppercase lines. */
function splitTitleLines(title: string): [string, string] {
  const idx = title.lastIndexOf(" ");
  if (idx === -1) return [title, ""];
  return [title.slice(0, idx), title.slice(idx + 1)];
}

const TITLE_LINES = SHOWCASE_SERVICES.map((item) => splitTitleLines(item.title));

/**
 * Infinite 3D cylindrical Services scroll index (exact auge-xp.com 9:15 AM scroll physics):
 * - Clean open left side with mirrored parenthesized index arc (001)..(007)
 * - Centered floating vertical filmstrip image whose top & bottom edges bow cleanly
 *   rainbow (∩) when scrolling down, bowl (∪) when scrolling up, flat at rest
 * - Seamless multi-copy curved Dusk Blue <-> Azure Mist background bands flattening at rest
 * - 2-line stacked uppercase orbital titles with velocity-linked clockwise/counter-clockwise
 *   center tilt, asymmetric leading-edge vertical stretch & trailing-edge squash, and hover
 *   glyph-scramble synced across both ink planes
 */
export function ServicesPage({
  initialIndex = 0,
  revealed = true,
  onGoHome,
  onOpenAbout,
}: ServicesPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  const rootRef = useRef<HTMLDivElement>(null);
  const darkBandPathRef = useRef<SVGPathElement>(null);
  const darkClipPathRef = useRef<SVGPathElement>(null);
  const stageClipPathRef = useRef<SVGPathElement>(null);

  const slideRefs = useRef<(HTMLImageElement | null)[]>([]);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lightTitleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const darkTitleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lightLine1Refs = useRef<(HTMLSpanElement | null)[]>([]);
  const lightLine2Refs = useRef<(HTMLSpanElement | null)[]>([]);
  const lightCatRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkLine1Refs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkLine2Refs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkCatRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lightIdxRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const darkIdxRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hitRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cancelScramblesRef = useRef<Array<() => void>>([]);

  const targetPosRef = useRef(initialIndex);
  const currentPosRef = useRef(initialIndex + LANDING_OFFSET);
  const cancelAutoMotionRef = useRef<() => void>(() => {});
  const hoveringControlRef = useRef(false);
  const lastInteractionRef = useRef(0);
  const revealedRef = useRef(revealed);
  const menuOpenRef = useRef(false);
  const lastActiveRef = useRef(initialIndex);

  revealedRef.current = revealed;
  menuOpenRef.current = menuOpen;

  // Scramble the active service's category label cleanly as each new item settles (matches auge-xp.com)
  useEffect(() => {
    if (!revealed) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const item = SHOWCASE_SERVICES[activeIndex];
    if (!item) return;
    const cancel = startScramble(
      lightCatRefs.current[activeIndex],
      item.category.toUpperCase(),
      520,
      reducedMotion,
      true,
      darkCatRefs.current[activeIndex],
    );
    return cancel;
  }, [activeIndex, revealed]);

  const triggerHoverScramble = useCallback((idx: number) => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    cancelScramblesRef.current[idx]?.();
    const [line1, line2] = TITLE_LINES[idx];
    const stop1 = startScramble(
      lightLine1Refs.current[idx],
      line1.toUpperCase(),
      460,
      reducedMotion,
      true,
      darkLine1Refs.current[idx],
    );
    const stop2 = line2
      ? startScramble(
          lightLine2Refs.current[idx],
          line2.toUpperCase(),
          540,
          reducedMotion,
          true,
          darkLine2Refs.current[idx],
        )
      : () => {};
    cancelScramblesRef.current[idx] = () => {
      stop1();
      stop2();
    };
  }, []);

  const scrollToService = useCallback((targetServiceIdx: number) => {
    cancelAutoMotionRef.current();
    lastInteractionRef.current = performance.now();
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

    const landingFrom = initialIndex + LANDING_OFFSET;
    const landingTo = initialIndex;
    let landingActive = !reducedMotion;
    let landingStartTime: number | null = null;
    let autoStepActive = false;
    let autoStartTime = 0;
    let autoFrom = 0;
    let autoTo = 0;

    if (reducedMotion) {
      currentPosRef.current = landingTo;
      targetPosRef.current = landingTo;
    } else {
      currentPosRef.current = landingFrom;
      targetPosRef.current = landingTo;
    }

    let dragging = false;
    let dragStartY = 0;
    let dragStartTarget = 0;
    let snapTimer: number | null = null;
    let bowCurrent = 0;
    let velSmooth = 0;
    let rafId = 0;
    let lastTime = performance.now();
    lastInteractionRef.current = lastTime;

    const cancelAutoMotion = () => {
      if (landingActive) {
        landingActive = false;
        targetPosRef.current = currentPosRef.current;
      }
      if (autoStepActive) {
        autoStepActive = false;
        targetPosRef.current = currentPosRef.current;
      }
    };
    cancelAutoMotionRef.current = cancelAutoMotion;

    const setWavePath = (d: string) => {
      darkBand.setAttribute("d", d);
      darkClip.setAttribute("d", d);
    };

    const scheduleSnap = (delayMs = 220) => {
      if (snapTimer !== null) window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        if (!dragging) {
          targetPosRef.current = Math.round(targetPosRef.current);
        }
        snapTimer = null;
      }, delayMs);
    };

    const onWheel = (event: WheelEvent) => {
      if (menuOpenRef.current || !revealedRef.current) return;
      event.preventDefault();
      cancelAutoMotion();
      lastInteractionRef.current = performance.now();
      targetPosRef.current += event.deltaY * 0.0046;
      scheduleSnap(220);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!revealedRef.current) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, .ap-morph-menu")
      ) {
        return;
      }
      cancelAutoMotion();
      lastInteractionRef.current = performance.now();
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
      lastInteractionRef.current = performance.now();
      targetPosRef.current =
        dragStartTarget - (event.clientY - dragStartY) * 0.0056;
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      lastInteractionRef.current = performance.now();
      scheduleSnap(60);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (menuOpenRef.current || !revealedRef.current) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        cancelAutoMotion();
        lastInteractionRef.current = performance.now();
        targetPosRef.current = Math.round(targetPosRef.current) + 1;
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        cancelAutoMotion();
        lastInteractionRef.current = performance.now();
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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let motionSignal = 0;

      if (landingActive) {
        if (!revealedRef.current) {
          // Hold crisp at start offset under the closed preloader / transition wave
          currentPosRef.current = landingFrom;
          motionSignal = 0;
        } else {
          if (landingStartTime === null) landingStartTime = now;
          const p = Math.min(1, (now - landingStartTime) / LANDING_DURATION_MS);
          const eased = 1 - Math.pow(1 - p, 4);
          const nextPos = landingFrom + (landingTo - landingFrom) * eased;
          const velPerSec = (nextPos - currentPosRef.current) / dt;
          currentPosRef.current = nextPos;
          motionSignal = Math.max(-1.45, Math.min(1.45, velPerSec / 4.2));
          if (p >= 1) {
            landingActive = false;
            currentPosRef.current = landingTo;
            targetPosRef.current = landingTo;
            lastInteractionRef.current = now;
          }
        }
      } else if (autoStepActive) {
        const p = Math.min(1, (now - autoStartTime) / AUTO_STEP_DURATION_MS);
        const eased = easeInOutCubic(p);
        const nextPos = autoFrom + (autoTo - autoFrom) * eased;
        const velPerSec = (nextPos - currentPosRef.current) / dt;
        currentPosRef.current = nextPos;
        motionSignal = Math.max(-1.45, Math.min(1.45, velPerSec / 4.8));
        if (p >= 1) {
          autoStepActive = false;
          currentPosRef.current = autoTo;
          targetPosRef.current = autoTo;
          lastInteractionRef.current = now;
        }
      } else {
        const diff = targetPosRef.current - currentPosRef.current;
        const lerp = reducedMotion ? 1 : 1 - Math.exp(-6.8 * dt);
        currentPosRef.current += diff * lerp;
        motionSignal = diff;

        // Reset idle countdown while dragging, menu is open, or hovering titles/thumbnails
        if (
          !revealedRef.current ||
          dragging ||
          menuOpenRef.current ||
          hoveringControlRef.current ||
          Math.abs(diff) >= 0.015
        ) {
          lastInteractionRef.current = now;
        } else if (
          !reducedMotion &&
          now - lastInteractionRef.current >= IDLE_DELAY_MS
        ) {
          // Gentle delayed +1 slot auto-switch when resting idle (matches auge-xp.com)
          autoStepActive = true;
          autoStartTime = now;
          autoFrom = currentPosRef.current;
          autoTo = Math.round(currentPosRef.current) + 1;
        }
      }

      const pos = currentPosRef.current;
      root.classList.toggle("is-landing", landingActive);
      const nearest = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
      if (revealedRef.current && !landingActive && nearest !== lastActiveRef.current) {
        lastActiveRef.current = nearest;
        setActiveIndex(nearest);
      }

      // Smooth velocity-driven bow (0 = flat at rest, >0 = ∩ rainbow down, <0 = ∪ bowl up)
      const targetBow = reducedMotion
        ? 0
        : Math.max(-0.075, Math.min(0.075, motionSignal * 0.095));
      bowCurrent += (targetBow - bowCurrent) * (1 - Math.exp(-10 * dt));

      // Smoothed scroll velocity for elastic word tilt + leading-edge stretch / trailing-edge squash
      const velTarget = reducedMotion
        ? 0
        : Math.max(-1.45, Math.min(1.45, motionSignal * 1.12));
      velSmooth += (velTarget - velSmooth) * (1 - Math.exp(-8.5 * dt));
      const velMag = Math.abs(velSmooth);
      // When content moves DOWN (velSmooth < 0), bottom words (off > 0) are the leading edge;
      // when content moves UP (velSmooth > 0), top words (off < 0) are the leading edge.
      const leadDir = velSmooth >= 0 ? -1 : 1;

      // 1. Live curved SVG barrel clip kept strictly inside [0..1] (Safari-proof!)
      // bow > 0 (scrolling down) => ∩ rainbow arch; bow < 0 (scrolling up) => ∪ bowl
      const b = Math.min(0.085, Math.abs(bowCurrent));
      const dStage =
        bowCurrent >= 0
          ? `M0 ${(b * 1.15).toFixed(4)} Q0.5 ${(-b * 1.15).toFixed(4)} 1 ${(b * 1.15).toFixed(4)} L1 1 Q0.5 ${(1 - b * 2.3).toFixed(4)} 0 1 Z`
          : `M0 0 Q0.5 ${(b * 2.3).toFixed(4)} 1 0 L1 ${(1 - b * 1.15).toFixed(4)} Q0.5 ${(1 + b * 1.15).toFixed(4)} 0 ${(1 - b * 1.15).toFixed(4)} Z`;
      stageClip.setAttribute("d", dStage);

      // 2. Seamless multi-copy Dusk Blue background bands (ZERO wrap teleportation!)
      // Each cycle = TOTAL (7 services): half Azure Mist, half Dusk Blue, scrolling smoothly forever.
      const baseCenter = wrapSigned(5 - pos, TOTAL);
      const halfSpan = 1.75;
      const stepPerItem = 0.24;
      const bgBow = bowCurrent * 1.1;

      let dPath = "";
      let topDark = false;
      let bottomDark = false;
      for (let k = -1; k <= 1; k++) {
        const c = baseCenter + k * TOTAL;
        const tY = 0.5 + (c - halfSpan) * stepPerItem;
        const bY = 0.5 + (c + halfSpan) * stepPerItem;
        if (bY < -0.3 || tY > 1.3) continue;
        dPath += `M0 ${tY.toFixed(4)} Q0.5 ${(tY - bgBow).toFixed(4)} 1 ${tY.toFixed(4)} L1 ${bY.toFixed(4)} Q0.5 ${(bY - bgBow).toFixed(4)} 0 ${bY.toFixed(4)} Z `;
        if (tY <= 0.08 && bY >= 0.08) topDark = true;
        if (tY <= 0.94 && bY >= 0.94) bottomDark = true;
      }
      setWavePath(dPath.trim() || "M0 -2 L1 -2 L1 -1 L0 -1 Z");

      root.classList.toggle("is-top-dark", topDark);
      root.classList.toggle("is-bottom-dark", bottomDark);

      const vpW = window.innerWidth;
      const vpH = window.innerHeight;
      const mobile = vpW <= 820;

      // Exact center image geometry so text & thumbnails stay mathematically locked at every size
      const photoW = mobile
        ? vpW * 0.84
        : Math.min(568, Math.max(320, vpW * 0.395));
      const photoHalfW = photoW * 0.5;
      const photoHalfH = ((photoW * 9.8) / 16) * 0.5;

      const clearY = photoHalfH + Math.min(44, Math.max(28, vpH * 0.048));
      const stepY = Math.min(68, Math.max(50, vpH * 0.078));
      const jumpY = clearY - stepY * 0.72;
      const baseArcTitleX = Math.max(96, photoW * 0.23);
      const thumbW = Math.min(82, Math.max(58, vpW * 0.059));

      for (let i = 0; i < TOTAL; i++) {
        const off = wrapSigned(i - pos, TOTAL); // -3.5 .. +3.5
        const abs = Math.abs(off);
        const sign = off === 0 ? 0 : off > 0 ? 1 : -1;

        // Smooth edge appearance / disappearance well before the ±3.5 wrap seam (zero pop!)
        const exitT = smoothstep(2.45, 3.38, abs);
        const edgeFade = 1 - exitT;
        const exitDrift = sign * exitT * 28;
        const exitScale = 1 - exitT * 0.14;

        // Keep words solid & crisp right as the curved wave peels upward (the spin IS the reveal!)
        const opacity = edgeFade;
        const visibility = opacity <= 0.002 ? "hidden" : "visible";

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

        // Left-edge curved miniature thumbnail filmstrip (active item tucks into the left border)
        const thumb = thumbRefs.current[i];
        if (thumb && !mobile) {
          const thumbPeakOut = Math.exp(-(off * off) / 0.28);
          const thumbX = 28 + abs * 4 - thumbPeakOut * (thumbW * 0.96);
          const thumbTy =
            sign *
              (Math.tanh(abs * 1.3) * (photoHalfH * 0.74) +
                abs * (stepY * 0.96)) +
            exitDrift * 0.7;
          thumb.style.transform = `translate3d(${thumbX.toFixed(1)}px, ${thumbTy.toFixed(1)}px, 0)`;
          thumb.style.opacity = opacity.toFixed(3);
          thumb.style.visibility = visibility;
          thumb.style.pointerEvents = abs < 3.0 ? "auto" : "none";
        }

        // Cylindrical vertical jump: ±1 clears top/bottom of photo, ±2 & ±3 foreshorten cleanly
        const baseTy = mobile
          ? off * 56
          : sign * (Math.tanh(abs * 1.48) * jumpY + abs * stepY);

        // Strong active-vs-orbital scale contrast (matches auge-xp.com Works hierarchy!)
        const focusBoost = Math.exp(-(abs * abs) / 0.34);
        const orbitalScale = Math.max(0.56, 0.72 - abs * 0.045);
        const baseScale = mobile
          ? Math.max(0.76, 1 - abs * 0.12)
          : orbitalScale + (1 - orbitalScale) * focusBoost;

        // Asymmetric leading-edge vertical stretch & trailing-edge squash on scroll
        const leadFactor = (off / 2.55) * leadDir * velMag;
        const stretchAmt = reducedMotion
          ? 0
          : Math.max(-0.32, Math.min(1.05, leadFactor * 1.08));
        const itemScaleY = baseScale * (1 + stretchAmt);
        const itemScaleX =
          baseScale *
          (stretchAmt > 0
            ? Math.max(0.74, 1 - stretchAmt * 0.18)
            : 1 - stretchAmt * 0.08);

        // Give tall leading-edge letters breathing room; bunch trailing stack tightly
        const tyShift =
          reducedMotion || abs < 0.02
            ? 0
            : sign *
              (leadFactor > 0
                ? Math.min(28, leadFactor * 22)
                : Math.max(-18, leadFactor * 16));

        const ty = baseTy + tyShift + exitDrift;

        // Smooth center-weighted tilt following scroll velocity (0° razor-horizontal at rest!)
        const tiltBell = Math.exp(-(off * off) / 2.4);
        const rotDeg = reducedMotion
          ? 0
          : Math.max(-9, Math.min(9, -velSmooth * 7.8 * tiltBell));

        const finalScaleX = itemScaleX * exitScale;
        const finalScaleY = itemScaleY * exitScale;

        // Horizontal pairing arc anchored from viewport center (50%):
        // Active (0) flanks the big photo left/right; ±1..±3 tuck smoothly above/below it
        const tuckT = smoothstep(0.68, 0.98, abs);
        const activeTitleX = photoHalfW + 26;
        const arcTitleX = Math.max(
          28,
          baseArcTitleX - Math.max(0, abs - 1) * (baseArcTitleX * 0.29),
        );
        const titleX = mobile
          ? 0
          : activeTitleX * (1 - tuckT) + arcTitleX * tuckT;

        const titleTransform = mobile
          ? `translate3d(-50%, ${ty.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${finalScaleX.toFixed(3)}, ${finalScaleY.toFixed(3)})`
          : `translate3d(${titleX.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${finalScaleX.toFixed(3)}, ${finalScaleY.toFixed(3)})`;

        const lightT = lightTitleRefs.current[i];
        const darkT = darkTitleRefs.current[i];
        const hitT = hitRefs.current[i];
        if (lightT) {
          lightT.style.transform = titleTransform;
          lightT.style.opacity = opacity.toFixed(3);
          lightT.style.visibility = visibility;
        }
        if (darkT) {
          darkT.style.transform = titleTransform;
          darkT.style.opacity = opacity.toFixed(3);
          darkT.style.visibility = visibility;
        }
        if (hitT) {
          hitT.style.transform = titleTransform;
          hitT.style.pointerEvents = abs < 2.95 ? "auto" : "none";
          hitT.style.visibility = visibility;
        }

        // Index (001)..(007) anchored with `right: 50%`: flanks photo left when active,
        // converges smoothly beside its paired title above/below the photo (zero collision!)
        const activeIdxX = -(photoHalfW + 22);
        const pairGap = Math.max(
          36,
          baseArcTitleX * 1.15 - Math.max(0, abs - 1) * (baseArcTitleX * 0.4),
        );
        const arcIdxX = arcTitleX - pairGap;
        const idxX = activeIdxX * (1 - tuckT) + arcIdxX * tuckT;
        const idxBaseScale = Math.max(0.86, 1 - abs * 0.03);
        const idxScaleY =
          Math.max(0.74, Math.min(1.62, idxBaseScale * (1 + stretchAmt * 0.72))) *
          exitScale;
        const idxScaleX =
          Math.max(0.78, Math.min(1.04, idxBaseScale * (1 - stretchAmt * 0.14))) *
          exitScale;
        const idxTransform = `translate3d(${idxX.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${idxScaleX.toFixed(3)}, ${idxScaleY.toFixed(3)})`;
        const idxOpacity = 0.96 * edgeFade;
        const idxVisibility = idxOpacity <= 0.002 ? "hidden" : "visible";

        const lightI = lightIdxRefs.current[i];
        const darkI = darkIdxRefs.current[i];
        if (lightI) {
          lightI.style.transform = idxTransform;
          lightI.style.opacity = idxOpacity.toFixed(3);
          lightI.style.visibility = idxVisibility;
        }
        if (darkI) {
          darkI.style.transform = idxTransform;
          darkI.style.opacity = idxOpacity.toFixed(3);
          darkI.style.visibility = idxVisibility;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (snapTimer !== null) window.clearTimeout(snapTimer);
      cancelScramblesRef.current.forEach((fn) => fn?.());
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [initialIndex]);

  const currentService = SHOWCASE_SERVICES[activeIndex] ?? SHOWCASE_SERVICES[0];

  const renderWheelText = (
    titleArr: React.MutableRefObject<(HTMLDivElement | null)[]>,
    line1Arr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
    line2Arr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
    catArr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
    idxArr: React.MutableRefObject<(HTMLSpanElement | null)[]>,
  ) =>
    SHOWCASE_SERVICES.map((item, idx) => {
      const [line1, line2] = TITLE_LINES[idx];
      return (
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
            <span className="ap-srv-title-text">
              <span
                ref={(el) => {
                  line1Arr.current[idx] = el;
                }}
                className="ap-srv-title-line"
              >
                {line1}
              </span>
              {line2 ? (
                <span
                  ref={(el) => {
                    line2Arr.current[idx] = el;
                  }}
                  className="ap-srv-title-line"
                >
                  {line2}
                </span>
              ) : null}
            </span>
            <span
              ref={(el) => {
                catArr.current[idx] = el;
              }}
              className="ap-srv-title-cat"
            >
              {item.category}
            </span>
          </div>
        </div>
      );
    });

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

      {/* Left-edge curved miniature thumbnail filmstrip */}
      <div className="ap-srv-thumbs" aria-hidden="false">
        {SHOWCASE_SERVICES.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              thumbRefs.current[idx] = el;
            }}
            type="button"
            className={`ap-srv-thumb ${activeIndex === idx ? "is-active" : ""}`}
            data-card-idx={idx + 1}
            onClick={() => scrollToService(idx)}
            onPointerEnter={() => {
              hoveringControlRef.current = true;
            }}
            onPointerLeave={() => {
              hoveringControlRef.current = false;
              lastInteractionRef.current = performance.now();
            }}
            aria-label={`Jump to service ${item.id}: ${item.title}`}
          >
            <img src={item.image} alt="" draggable={false} />
          </button>
        ))}
      </div>

      {/* Centered floating vertical filmstrip image drum */}
      <div className="ap-srv-stage-wrap" data-card-idx={0}>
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
        {renderWheelText(
          lightTitleRefs,
          lightLine1Refs,
          lightLine2Refs,
          lightCatRefs,
          lightIdxRefs,
        )}
      </div>
      <div className="ap-srv-plane ap-srv-plane--dark" aria-hidden="true">
        {renderWheelText(
          darkTitleRefs,
          darkLine1Refs,
          darkLine2Refs,
          darkCatRefs,
          darkIdxRefs,
        )}
      </div>

      {/* Clickable hit targets for the 3D title wheel (hover triggers synced glyph scramble) */}
      <div className="ap-srv-hits">
        {SHOWCASE_SERVICES.map((item, idx) => {
          const [line1, line2] = TITLE_LINES[idx];
          return (
            <button
              key={item.id}
              ref={(el) => {
                hitRefs.current[idx] = el;
              }}
              type="button"
              className="ap-srv-hit"
              onClick={() => scrollToService(idx)}
              onPointerEnter={() => {
                hoveringControlRef.current = true;
                triggerHoverScramble(idx);
              }}
              onPointerLeave={() => {
                hoveringControlRef.current = false;
                lastInteractionRef.current = performance.now();
              }}
              aria-label={`Focus service ${item.id}: ${item.title}`}
            >
              <span className="ap-srv-title-line">{line1}</span>
              {line2 ? <span className="ap-srv-title-line">{line2}</span> : null}
            </button>
          );
        })}
      </div>

      {/* Top-right AP mark with shared CRT slice-glitch hover (returns home via curved transition) */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="adaptive"
      />

      {/* Reused Morphing Menu & Custom Cursor */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "about") onOpenAbout();
        }}
      />

      <CustomCursor
        badgeText="View Services"
        cardSelector=".ap-srv-stage-wrap, .ap-srv-thumb"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen}
      />

      {/* Minimal Bottom Bar matching HomeShowcase & auge-xp.com */}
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
