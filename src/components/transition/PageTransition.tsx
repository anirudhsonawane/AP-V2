import { useEffect, useRef } from "react";

import "./PageTransition.css";

interface PageTransitionProps {
  /** Incremented each time a transition should play. */
  triggerKey: number;
  /** Label shown dead-center during the wave wipe (e.g. "SERVICES", "ABOUT", "HOME"). */
  label: string;
  /** Fired right when the curved wave covers 100% of the screen so the page underneath can swap invisibly. */
  onMidpoint: () => void;
  /** Fired right as the curved wave begins peeling upward off the top. */
  onPeelStart?: () => void;
  /** Fired once the peel-out animation completes. */
  onComplete?: () => void;
}

const UPPER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Curved concave SVG wave page transition (matches auge-xp.com 00:02.6 -> 00:05.6).
 * - Sweep IN: concave arch rising upward to cover viewport.
 * - Hold: centered uppercase word with organic scramble + italic serif accent + 000->100 counter.
 * - Peel OUT: bottom edge sweeps upward with gentle downward belly curve exposing the next page underneath.
 */
export function PageTransition({
  triggerKey,
  label,
  onMidpoint,
  onPeelStart,
  onComplete,
}: PageTransitionProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<SVGPathElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  const onMidpointRef = useRef(onMidpoint);
  const onPeelStartRef = useRef(onPeelStart);
  const onCompleteRef = useRef(onComplete);
  onMidpointRef.current = onMidpoint;
  onPeelStartRef.current = onPeelStart;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (triggerKey === 0) return;

    const root = rootRef.current;
    const wave = waveRef.current;
    const word = wordRef.current;
    const counter = counterRef.current;
    if (!root || !wave || !word || !counter) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      onMidpointRef.current();
      onPeelStartRef.current?.();
      onCompleteRef.current?.();
      return;
    }

    let rafId = 0;
    let disposed = false;
    const timers: number[] = [];

    const setWaveD = (d: string) => wave.setAttribute("d", d);

    const renderWord = (progress: number, italicIdx: number) => {
      const chars = Array.from(label);
      const html = chars
        .map((ch, idx) => {
          if (ch === " ") return "<span>&nbsp;</span>";
          const settled = progress >= 0.25 + (idx / Math.max(1, chars.length)) * 0.65;
          const display = settled
            ? ch
            : UPPER_GLYPHS[Math.floor(Math.random() * UPPER_GLYPHS.length)];
          return idx === italicIdx
            ? `<span class="ap-pt-italic">${display}</span>`
            : `<span>${display}</span>`;
        })
        .join("");
      word.innerHTML = html;
    };

    root.classList.remove("is-done", "is-text-in", "is-text-out");
    setWaveD("M0 1 L1 1 L1 1 Q0.5 1 0 1 Z");
    counter.textContent = "000";
    renderWord(0, Math.min(2, Math.max(0, Math.floor(label.length / 2) - 1)));

    // Phase 1 (0 -> 540ms): Concave curved wave sweeps UP to cover the viewport
    const startIn = performance.now();
    const durIn = 540;

    const sweepIn = (now: number) => {
      if (disposed) return;
      const t = Math.min(1, (now - startIn) / durIn);
      const e = easeInOutCubic(t);
      const edgeY = 1 - e;
      const bow = Math.sin(t * Math.PI) * 0.14;
      const ctrlY = Math.max(-0.18, edgeY - bow);
      setWaveD(
        `M0 1 L1 1 L1 ${edgeY.toFixed(4)} Q0.5 ${ctrlY.toFixed(4)} 0 ${edgeY.toFixed(4)} Z`,
      );
      if (t < 1) {
        rafId = requestAnimationFrame(sweepIn);
      } else {
        setWaveD("M0 0 L1 0 L1 1 Q0.5 1 0 1 Z");
        // Swap underlying route completely invisibly under solid Dusk Blue!
        onMidpointRef.current();
        root.classList.add("is-text-in");

        // Phase 2 (540 -> 1620ms): Scramble word with shifting italic serif accent + 000->100 counter
        const holdStart = performance.now();
        const holdDur = 1080;
        let lastSwap = 0;
        const italicSlot = Math.max(0, Math.floor(label.length * 0.52));

        const tickHold = (tNow: number) => {
          if (disposed) return;
          const p = Math.min(1, (tNow - holdStart) / holdDur);
          counter.textContent = String(
            Math.round(easeInOutCubic(p) * 100),
          ).padStart(3, "0");

          if (tNow - lastSwap >= 55 || p >= 1) {
            lastSwap = tNow;
            renderWord(p, italicSlot);
          }

          if (p < 1) {
            rafId = requestAnimationFrame(tickHold);
          } else {
            // Confident resting beat on 100, then tuck text out & peel curved wave upward
            timers.push(
              window.setTimeout(() => {
                if (disposed) return;
                root.classList.add("is-text-out");
              }, 340),
            );
            timers.push(
              window.setTimeout(() => {
                if (disposed) return;
                onPeelStartRef.current?.();
                const peelStart = performance.now();
                const peelDur = 560;

                const peelOut = (pNow: number) => {
                  if (disposed) return;
                  const pt = Math.min(1, (pNow - peelStart) / peelDur);
                  const pe = easeInOutCubic(pt);
                  const pEdge = 1 - pe;
                  // Gentle downward belly curve (edges lift slightly ahead of center, matching 00:05.2 -> 00:05.6)
                  const pBow = Math.sin(pt * Math.PI) * 0.1;
                  const pCtrl = Math.min(1.16, pEdge + pBow);
                  setWaveD(
                    `M0 0 L1 0 L1 ${pEdge.toFixed(4)} Q0.5 ${pCtrl.toFixed(4)} 0 ${pEdge.toFixed(4)} Z`,
                  );
                  if (pt < 1) {
                    rafId = requestAnimationFrame(peelOut);
                  } else {
                    root.classList.add("is-done");
                    onCompleteRef.current?.();
                  }
                };
                rafId = requestAnimationFrame(peelOut);
              }, 560),
            );
          }
        };
        rafId = requestAnimationFrame(tickHold);
      }
    };

    rafId = requestAnimationFrame(sweepIn);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [triggerKey, label]);

  if (triggerKey === 0) return null;

  return (
    <div ref={rootRef} className="ap-pt is-done" aria-hidden="true">
      <svg
        className="ap-pt-svg"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
      >
        <path
          ref={waveRef}
          fill="#26538d"
          d="M0 1 L1 1 L1 1 Q0.5 1 0 1 Z"
        />
      </svg>

      <div className="ap-pt-center">
        <div ref={wordRef} className="ap-pt-word" />
      </div>

      <span ref={counterRef} className="ap-pt-counter">
        000
      </span>
    </div>
  );
}

export default PageTransition;
