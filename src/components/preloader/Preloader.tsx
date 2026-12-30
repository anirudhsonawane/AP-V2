import { useEffect, useRef } from "react";

import "./Preloader.css";

interface PreloaderProps {
  title?: string;
  subtitle?: string;
  playKey?: number;
  /** Fires right as the curved Dusk Blue wave starts peeling off the top. */
  onRevealStart?: () => void;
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
  onRevealStart,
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

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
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
      onRevealStartRef.current?.();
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

    document.body.style.overflow = "hidden";
    root.classList.remove(
      "is-done",
      "is-peeling",
      "is-peeling-light",
      "is-glitching",
      "is-exiting",
      "is-words-in",
      "is-counter-in",
    );
    stone.setAttribute("opacity", "1");
    stone.setAttribute("d", "M0 0 L1 0 L1 1 Q0.5 1 0 1 Z");
    setWaveD("M0 1 L1 1 L1 1 Q0.5 1 0 1 Z");
    setCounterText("000");
    setSubText(makeSeededScramble(subtitle));

    // Phase 1a (200ms): AYUSH + scrambled Pharma & Engineering rise out of clip masks
    timers.push(
      window.setTimeout(() => {
        if (!disposed) root.classList.add("is-words-in");
      }, 200),
    );

    // Build 3 unique random loading pause checkpoints per load/replay (e.g. 61 -> 84 -> 96 -> 100)
    const randInt = (min: number, max: number) =>
      Math.floor(min + Math.random() * (max - min + 1));
    const cp0 = randInt(32, 44);
    const cp1 = randInt(56, 68);
    const cp2 = randInt(76, 88);
    const cp3 = randInt(93, 98);

    // Piecewise timeline relative to Phase 1b start (500ms):
    // [startMs, endMs, fromVal, toVal, glitchOnHold]
    const counterSegments = [
      { start: 0, end: 1350, from: 0, to: cp0, glitch: false },
      { start: 1350, end: 1850, from: cp0, to: cp1, glitch: false },
      { start: 1850, end: 2070, from: cp1, to: cp1, glitch: true }, // Hold #1 + 0.22s glitch
      { start: 2070, end: 2430, from: cp1, to: cp2, glitch: false },
      { start: 2430, end: 2670, from: cp2, to: cp2, glitch: true }, // Hold #2 + 0.24s glitch
      { start: 2670, end: 2990, from: cp2, to: cp3, glitch: false },
      { start: 2990, end: 3190, from: cp3, to: cp3, glitch: true }, // Hold #3 + 0.20s glitch
      { start: 3190, end: 3380, from: cp3, to: 100, glitch: false },
    ];
    const totalCounterMs = 3380;

    // Phase 1b (500ms): Full balanced letter-by-letter decode + 3-stop realistic counter
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        scrambleSubtitle(1150);
        root.classList.add("is-counter-in");

        const cntStart = performance.now();
        let lastGlitch = false;

        const tickCounter = (now: number) => {
          if (disposed) return;
          const elapsed = now - cntStart;

          if (elapsed >= totalCounterMs) {
            setCounterText("100");
            if (lastGlitch) {
              lastGlitch = false;
              root.classList.remove("is-glitching");
            }
            return;
          }

          const seg =
            counterSegments.find((s) => elapsed >= s.start && elapsed < s.end) ??
            counterSegments[counterSegments.length - 1];
          const localP =
            seg.end > seg.start
              ? Math.min(1, (elapsed - seg.start) / (seg.end - seg.start))
              : 1;
          const val = Math.round(
            seg.from + (seg.to - seg.from) * easeInOutCubic(localP),
          );
          setCounterText(String(val).padStart(3, "0"));

          if (seg.glitch !== lastGlitch) {
            lastGlitch = seg.glitch;
            root.classList.toggle("is-glitching", seg.glitch);
          }

          counterRaf = requestAnimationFrame(tickCounter);
        };
        counterRaf = requestAnimationFrame(tickCounter);
      }, 500),
    );

    // Phase 2 (1850ms): Curved concave Dusk Blue (#26538D) SVG wave sweeps UP smoothly.
    // Subtitle stays locked as exact "Pharma & Engineering" — NO second random-letter scramble!
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        cancelAnimationFrame(scrambleRaf);
        setSubText(subtitle);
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

    // Phase 3 (4120ms): Hold 100 razor-sharp briefly, then tuck both words up cleanly
    timers.push(
      window.setTimeout(() => {
        if (!disposed) {
          root.classList.remove("is-glitching");
          root.classList.add("is-exiting");
        }
      }, 4120),
    );

    // Phase 4 (4620ms): Hide both text planes completely, notify homepage reveal,
    // and peel the pure curved Dusk Blue wave off the top
    timers.push(
      window.setTimeout(() => {
        if (disposed) return;
        root.classList.add("is-peeling");
        onRevealStartRef.current?.();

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
      }, 4620),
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

      <div className="ap-loader-plane ap-loader-plane--dark" aria-hidden="true">
        <div className="ap-loader-center">
          <span className="ap-loader-mask">
            <span className="ap-loader-title">{title}</span>
          </span>
          <span className="ap-loader-mask">
            <span className="ap-loader-subtitle ap-glitch-host">
              <span ref={subDarkRef} className="ap-glitch-base">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--1" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--2" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--3" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--4" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--5" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-slice ap-glitch-slice--6" aria-hidden="true">
                {subtitle}
              </span>
              <span className="ap-glitch-bar ap-glitch-bar--1" aria-hidden="true" />
              <span className="ap-glitch-bar ap-glitch-bar--2" aria-hidden="true" />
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
