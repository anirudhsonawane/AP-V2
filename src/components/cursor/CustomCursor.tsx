import { useEffect, useRef, useState } from "react";

import { startScramble } from "../../utils/scramble";
import "./CustomCursor.css";

export interface CustomCursorProps {
  /** Label shown inside the floating hover badge (e.g. "View Services"). */
  badgeText?: string;
  /** CSS selector for the interactive media elements that trigger the badge & pause. */
  cardSelector?: string;
  /** Kept for compatibility; dot now uses native mix-blend-mode: difference on all surfaces. */
  darkSurfaceSelector?: string;
  /** When true, suppresses card hover detection so the open menu never triggers a card. */
  suspended?: boolean;
  /** Called whenever the hovered card index changes (or null when leaving all cards). */
  onHoverCardChange?: (idx: number | null) => void;
}

/**
 * Standalone trailing diamond cursor dot + expanding cursor-following hover badge.
 * - Renders dot and badge as separate top-level `position: fixed` siblings so
 *   `mix-blend-mode: difference` on the dot blends directly against every page
 *   color (Azure Mist, Dusk Blue, photos, text, and split wave borders) without
 *   being isolated by a transformed wrapper — while keeping the badge razor-crisp.
 */
export function CustomCursor({
  badgeText = "View Services",
  cardSelector = ".ap-stair-media",
  suspended = false,
  onHoverCardChange,
}: CustomCursorProps) {
  const [cursorVisible, setCursorVisible] = useState(false);
  const [isCardActive, setIsCardActive] = useState(false);

  const dotRef = useRef<HTMLSpanElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const badgeTextRef = useRef<HTMLSpanElement>(null);
  const pointerTargetRef = useRef({ x: -100, y: -100, visible: false });
  const pointerPosRef = useRef({ x: -100, y: -100 });
  const suspendedRef = useRef(suspended);
  const isCardActiveRef = useRef(false);
  const onHoverChangeRef = useRef(onHoverCardChange);

  suspendedRef.current = suspended;
  onHoverChangeRef.current = onHoverCardChange;

  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!finePointer) return;

    const dot = dotRef.current;
    const badge = badgeRef.current;
    if (!dot || !badge) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let lastCardIdx: number | null = null;
    let dotScale = 0;
    let badgeOpen = 0;
    let cancelBadgeScramble = () => {};

    const updateHovered = (nextIdx: number | null) => {
      if (nextIdx === lastCardIdx) return;
      lastCardIdx = nextIdx;
      const active = nextIdx !== null;
      isCardActiveRef.current = active;
      setIsCardActive(active);
      onHoverChangeRef.current?.(nextIdx);

      cancelBadgeScramble();
      if (active) {
        cancelBadgeScramble = startScramble(
          badgeTextRef.current,
          badgeText,
          480,
          reducedMotion,
        );
      } else if (badgeTextRef.current) {
        badgeTextRef.current.textContent = badgeText;
      }
    };

    const onMove = (event: MouseEvent | PointerEvent) => {
      if (!pointerTargetRef.current.visible) {
        pointerPosRef.current.x = event.clientX;
        pointerPosRef.current.y = event.clientY;
        pointerTargetRef.current.visible = true;
        setCursorVisible(true);
      }
      pointerTargetRef.current.x = event.clientX;
      pointerTargetRef.current.y = event.clientY;
    };

    const onLeaveDoc = () => {
      pointerTargetRef.current.visible = false;
      setCursorVisible(false);
      updateHovered(null);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeaveDoc);

    const tick = () => {
      const target = pointerTargetRef.current;
      const pos = pointerPosRef.current;
      const ease = reducedMotion ? 1 : 0.22;
      pos.x += (target.x - pos.x) * ease;
      pos.y += (target.y - pos.y) * ease;

      const dotTarget = target.visible && !isCardActiveRef.current ? 1 : 0;
      const badgeTarget = target.visible && isCardActiveRef.current ? 1 : 0;
      const scaleEase = reducedMotion ? 1 : 0.26;
      dotScale += (dotTarget - dotScale) * scaleEase;
      badgeOpen += (badgeTarget - badgeOpen) * scaleEase;

      const bScaleX = badgeOpen;
      const bScaleY = 0.72 + badgeOpen * 0.28;
      dot.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(45deg) scale(${dotScale.toFixed(3)})`;
      dot.style.visibility = dotScale > 0.01 ? "visible" : "hidden";
      badge.style.transform = `translate3d(${(pos.x + 14).toFixed(1)}px, ${(pos.y + 18).toFixed(1)}px, 0) scaleX(${bScaleX.toFixed(3)}) scaleY(${bScaleY.toFixed(3)})`;

      if (target.visible) {
        const hit = document.elementFromPoint(target.x, target.y);

        if (!suspendedRef.current) {
          const mediaEl = hit?.closest<HTMLElement>(cardSelector);
          const rawIdx = mediaEl ? Number(mediaEl.dataset.cardIdx ?? "-1") : -1;
          const resolved = Number.isFinite(rawIdx) && rawIdx >= 0 ? rawIdx : null;
          updateHovered(resolved);
        } else {
          updateHovered(null);
        }
      } else {
        updateHovered(null);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      cancelBadgeScramble();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("pointerleave", onLeaveDoc);
    };
  }, [badgeText, cardSelector]);

  return (
    <>
      <span
        ref={dotRef}
        className={`ap-cursor-dot ${cursorVisible && !isCardActive ? "is-visible" : ""}`}
        aria-hidden="true"
      />
      <span
        ref={badgeRef}
        className={`ap-cursor-badge ${cursorVisible && isCardActive ? "is-card-active" : ""}`}
        aria-hidden="true"
      >
        <span ref={badgeTextRef}>{badgeText}</span>
      </span>
    </>
  );
}

export default CustomCursor;
