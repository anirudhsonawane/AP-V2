import { useEffect, useRef } from "react";

import "./Preloader.css";

interface PreloaderProps {
  title?: string;
  subtitle?: string;
  playKey?: number;
  onComplete?: () => void;
}

const UPPER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_GLYPHS = "abcdefghijklmnopqrstuvwxyz";

function randomGlyphFor(ch: string): string {
  if (ch === " " || ch === "©" || ch === "&") return ch;
  const isUpper = ch === ch.toUpperCase() && ch !== ch.toLowerCase();
  const pool = isUpper ? UPPER_GLYPHS : LOWER_GLYPHS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function makeSeededScramble(text: string): string {
  return Array.from(text, (ch) => randomGlyphFor(ch)).join("");
}

export function Preloader({
  title = "AYUSH",
  subtitle = "Pharma & Engineering",
  playKey = 0,
  onComplete,
}: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stoneRef = useRef<SVGPathElement>(null);
  const duskWaveRef = useRef<SVGPathElement>(null);
  const duskClipRef = useRef<SVGPathElement>(null);
  const subLightRef = useRef<HTMLSpanElement>(null);
  const subDarkRef = useRef<HTMLSpanElement>(null);
  const cntLightRef = useRef<HTMLSpanElement>(null);
  const cntDarkRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const root = rootRef.current;
    const stone = stoneRef.current;
    const duskWave = duskWaveRef.current;
    const duskClip = duskClipRef.current;
    const subLight = subLightRef.current;
    const subDark = subDarkRef.current;
    const cntLight = cntLightRef.current;
    const cntDark = cntDarkRef.current;

    if (
      !root ||
      !stone ||
      !duskWave ||
      !duskClip ||
      !subLight ||
      !subDark ||
      !cntLight ||
      !cntDark
    ) {
      return;
    }

    const setSubText = (val: string) => {
      subLight.textContent = val;
      subDark.textContent = val;
    };

    const setCounterText = (val: string) => {
      cntLight.textContent = val;
      cntDark.textContent = val;
    };

    const setWaveD = (d: string) => {
      duskWave.setAttribute("d", d);
      duskClip.setAttribute("d", d);
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      root.classList.add("is-done");
      document.body.style.overflow = "";
      onCompleteRef.current?.();
      return;
    }

    const timers: number[] = [];
    let waveRaf = 0;
    let scrambleRaf = 0;
    let counterRaf = 0;
    let disposed = false;

    const scrambleSubtitle = (durationMs: number) => {
      cancelAnimationFrame(scrambleRaf);
      const start = performance.now();
      // Randomized per-character settle thresholds so BOTH "Pharma" and
      // "Engineering" visibly form letter-by-letter across the whole decode.
      const thresholds = Array.from(subtitle, (ch) =>
        ch === " " || ch === "©" || ch === "&" ? 0 : 0.18 + Math.random() * 0.78,
      );
      const current = Array.from(subtitle, (ch) => randomGlyphFor(ch));
      let lastSwap = 0;
      setSubText(current.join(""));

      const step = (now: number) => {
        if (disposed) return;
        const p = Math.min(1, (now - start) / durationMs);
        const shouldSwap = now - lastSwap >= 42;
        if (shouldSwap) lastSwap = now;

        for (let i = 0; i < subtitle.length; i++) {
          const ch = subtitle[i];
          if (ch === " " || ch === "©" || ch === "&" || p >= thresholds[i]) {
            current[i] = ch;
          } else if (shouldSwap) {
            current[i] = randomGlyphFor(ch);
          }
        }
        setSubText(current.join(""));
        if (p < 1) {
          scrambleRaf = requestAnimationFrame(step);
        } else {
          setSubText(subtitle);
        }
      };
      scrambleRaf = requestAnimationFrame(step);
    };

    // Reset initial state cleanly for both initial load and replay
    document.body.style.overflow = "hidden";
    root.classList.remove(
      "is-done",
      "is-peeling",
      "is-peeling-light",
      "is-exiting",
      "is-words-in",
      "is-counter-in",
    );
    stone.setAttribute("opacity", "1");
    stone.setAttribute("d", "M0 0 L1 0 L1 1 Q0.5 1 0 1 Z");
    setWaveD("M0 1 L1 1 L1 1 Q0.5 1 0 1 Z");
    setCounterText("000");
    // Seed scrambled immediately so "Pharma" never flashes settled while rising
    setSubText(makeSeededScramble(subtitle));

    // Phase 1a (200ms): AYUSH + scrambled Pharma & Engineering rise out of clip masks
    timers.push(
      window.setTimeout(() => {
        if (!disposed) root.classList.add("is-words-in");
      }, 200),
    );

    // Phase 1b (500ms): Full balanced letter-by-letter decode + 000 -> 100 counter
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        scrambleSubtitle(1150);
        root.classList.add("is-counter-in");

        const cntStart = performance.now();
        const cntDur = 2700;
        const tickCounter = (now: number) => {
          if (disposed) return;
          const p = Math.min(1, (now - cntStart) / cntDur);
          const val = Math.floor(easeInOutCubic(p) * 100);
          setCounterText(String(val).padStart(3, "0"));
          if (p < 1) counterRaf = requestAnimationFrame(tickCounter);
        };
        counterRaf = requestAnimationFrame(tickCounter);
      }, 500),
    );

    // Phase 2 (1850ms): Curved concave Dusk Blue (#26538D) SVG wave sweeps UP smoothly
    // while dual clipPath plane flips text cleanly from Dusk Blue -> Azure Mist along the arc
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        scrambleSubtitle(1150);
        const start = performance.now();
        const duration = 660;

        const sweepIn = (now: number) => {
          if (disposed) return;
          const t = Math.min(1, (now - start) / duration);
          const e = easeInOutCubic(t);
          const edgeY = 1 - e;
          const bow = Math.sin(t * Math.PI) * 0.16;
          const ctrlY = Math.max(-0.2, edgeY - bow);
          setWaveD(
            `M0 1 L1 1 L1 ${edgeY.toFixed(4)} Q0.5 ${ctrlY.toFixed(4)} 0 ${edgeY.toFixed(4)} Z`,
          );
          if (t < 1) {
            waveRaf = requestAnimationFrame(sweepIn);
          } else {
            setWaveD("M0 0 L1 0 L1 1 Q0.5 1 0 1 Z");
            stone.setAttribute("opacity", "0");
            root.classList.add("is-peeling-light");
          }
        };
        waveRaf = requestAnimationFrame(sweepIn);
      }, 1850),
    );

    // Phase 3 (3420ms): Both words tuck smoothly upward through clip masks at 100
    timers.push(
      window.setTimeout(() => {
        if (!disposed) root.classList.add("is-exiting");
      }, 3420),
    );

    // Phase 4 (3920ms): Hide both text planes completely, then peel the pure curved Dusk Blue wave off the top
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        root.classList.add("is-peeling");
        const start = performance.now();
        const duration = 640;

        const peelOut = (now: number) => {
          if (disposed) return;
          const t = Math.min(1, (now - start) / duration);
          const e = easeInOutCubic(t);
          const edgeY = 1 - e;
          const bow = Math.sin(t * Math.PI) * 0.16;
          const ctrlY = Math.max(-0.2, edgeY - bow);
          setWaveD(
            `M0 0 L1 0 L1 ${edgeY.toFixed(4)} Q0.5 ${ctrlY.toFixed(4)} 0 ${edgeY.toFixed(4)} Z`,
          );
          if (t < 1) {
            waveRaf = requestAnimationFrame(peelOut);
          } else {
            root.classList.add("is-done");
            document.body.style.overflow = "";
            onCompleteRef.current?.();
          }
        };
        waveRaf = requestAnimationFrame(peelOut);
      }, 3860),
    );

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(waveRaf);
      cancelAnimationFrame(scrambleRaf);
      cancelAnimationFrame(counterRaf);
      document.body.style.overflow = "";
    };
  }, [playKey, subtitle]);

  return (
    <div
      ref={rootRef}
      className="ap-preloader"
      role="status"
      aria-label={`Loading ${title} ${subtitle}`}
    >
      <svg
        className="ap-preloader-svg"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="apDuskWaveClip" clipPathUnits="objectBoundingBox">
            <path ref={duskClipRef} d="M0 1 L1 1 L1 1 Q0.5 1 0 1 Z" />
          </clipPath>
        </defs>
        <path
          ref={stoneRef}
          fill="#f0ffff"
          d="M0 0 L1 0 L1 1 Q0.5 1 0 1 Z"
        />
        <path
          ref={duskWaveRef}
          fill="#26538d"
          d="M0 1 L1 1 L1 1 Q0.5 1 0 1 Z"
        />
      </svg>

      {/* Bottom Azure Mist (#F0FFFF) layer with Dusk Blue (#26538D) ink */}
      <div className="ap-loader-plane ap-loader-plane--light">
        <div className="ap-loader-center">
          <span className="ap-loader-mask">
            <span className="ap-loader-title">{title}</span>
          </span>
          <span className="ap-loader-mask">
            <span ref={subLightRef} className="ap-loader-subtitle">
              {subtitle}
            </span>
          </span>
        </div>
        <span ref={cntLightRef} className="ap-loader-counter">
          000
        </span>
      </div>

      {/* Top Dusk Blue (#26538D) layer clipped to the exact curved SVG wave */}
      <div className="ap-loader-plane ap-loader-plane--dark" aria-hidden="true">
        <div className="ap-loader-center">
          <span className="ap-loader-mask">
            <span className="ap-loader-title">{title}</span>
          </span>
          <span className="ap-loader-mask">
            <span ref={subDarkRef} className="ap-loader-subtitle">
              {subtitle}
            </span>
          </span>
        </div>
        <span ref={cntDarkRef} className="ap-loader-counter">
          000
        </span>
      </div>
    </div>
  );
}

export default Preloader;
