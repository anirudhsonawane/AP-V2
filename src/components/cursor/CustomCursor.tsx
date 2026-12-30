import { useEffect, useRef, useState } from "react";

import { startScramble } from "../../utils/scramble";
import "./CustomCursor.css";

export interface CustomCursorProps {
  /** Label shown inside the floating hover badge (e.g. "View Services"). */
  badgeText?: string;
  /** CSS selector for the interactive media elements that trigger the badge & pause. */
  cardSelector?: string;
  /** CSS selector for dark surfaces where the diamond dot switches to Azure Mist. */
  darkSurfaceSelector?: string;
  /** When true, suppresses card hover detection so the open menu never triggers a card. */
  suspended?: boolean;
  /** Called whenever the hovered card index changes (or null when leaving all cards). */
  onHoverCardChange?: (idx: number | null) => void;
}

/**
 * Standalone trailing diamond cursor dot + expanding cursor-following hover badge.
 * - Uses live elementFromPoint hit-testing so cards trigger reliably even when moving
 *   under a stationary cursor, and never trigger on clipped empty space.
 * - Manages visibility in React state so re-renders never wipe `is-visible`.
 */
export function CustomCursor({
  badgeText = "View Services",
  cardSelector = ".ap-stair-media",
  darkSurfaceSelector = ".ap-morph-menu",
  suspended = false,
  onHoverCardChange,
}: CustomCursorProps) {
  const [cursorVisible, setCursorVisible] = useState(false);
  const [isCardActive, setIsCardActive] = useState(false);

  const layerRef = useRef<HTMLDivElement>(null);
  const badgeTextRef = useRef<HTMLSpanElement>(null);
  const pointerTargetRef = useRef({ x: -100, y: -100, visible: false });
  const pointerPosRef = useRef({ x: -100, y: -100 });
  const suspendedRef = useRef(suspended);
  const onHoverChangeRef = useRef(onHoverCardChange);

  suspendedRef.current = suspended;
  onHoverChangeRef.current = onHoverCardChange;

  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!finePointer) return;

    const layer = layerRef.current;
    if (!layer) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let lastCardIdx: number | null = null;
    let cancelBadgeScramble = () => {};

    const updateHovered = (nextIdx: number | null) => {
      if (nextIdx === lastCardIdx) return;
      lastCardIdx = nextIdx;
      setIsCardActive(nextIdx !== null);
      onHoverChangeRef.current?.(nextIdx);

      cancelBadgeScramble();
      if (nextIdx !== null) {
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
      layer.dataset.onDark = "false";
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
      layer.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;

      if (target.visible) {
        const hit = document.elementFromPoint(target.x, target.y);
        const onDark =
          Boolean(hit?.closest(darkSurfaceSelector)) &&
          !hit?.closest(".ap-morph-link.is-active");
        layer.dataset.onDark = onDark ? "true" : "false";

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
  }, [badgeText, cardSelector, darkSurfaceSelector]);

  return (
    <div
      ref={layerRef}
      className={`ap-cursor-layer ${cursorVisible ? "is-visible" : ""} ${isCardActive ? "is-card-active" : ""}`}
      aria-hidden="true"
    >
      <span className="ap-cursor-dot" />
      <span className="ap-cursor-badge">
        <span ref={badgeTextRef}>{badgeText}</span>
      </span>
    </div>
  );
}

export default CustomCursor;
