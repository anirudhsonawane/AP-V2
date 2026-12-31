import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";

import { startScramble } from "../../utils/scramble";
import { CornerLogo } from "../brand/CornerLogo";
import { CustomCursor } from "../cursor/CustomCursor";
import { MorphMenu } from "../menu/MorphMenu";
import "./AboutPage.css";

interface AboutPageProps {
  /** Becomes true right as the curved wave transition begins peeling upward. */
  revealed?: boolean;
  /** Navigate back to home via curved wave transition. */
  onGoHome: () => void;
  /** Navigate to services via curved wave transition. */
  onOpenServices: (serviceIdx?: number) => void;
}

const HERO_SEQUENCE = ["OUR", "STORY", "OUR STORY"] as const;
const CUE_LABEL = "HELLO";
const REEL_CUE_LABEL = "PLAY SHOWREEL";

/** Hard-cut strobe cadence (ms) settling permanently on OUR STORY */
const WORD_CUTS_MS = [0, 480, 960] as const;
const CUE_SCRAMBLE_MS = 1480;

/** Fast editorial hard-cut image reels matching reference recording (00:05 -> 00:15) */
const ROW1_REEL = [
  "/assets/services/airflow.jpg",
  "/assets/services/hvac.jpg",
  "/assets/services/gas-sampling.jpg",
  "/assets/services/pure-steam.jpg",
  "/assets/services/csv-validation.jpg",
] as const;

const ROW4_REEL = [
  "/assets/services/aseptic.jpg",
  "/assets/services/cleanroom.jpg",
  "/assets/services/csv-validation.jpg",
  "/assets/services/airflow.jpg",
] as const;

const UPPER_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Brief single-letter editorial glyph flicker (matches 00:08.6 EQP / 00:10.3 XECOMES / 00:11.6 KE).
 * Swaps one random letter span for ~280ms and snaps cleanly back to the exact original character.
 */
function triggerSingleGlyphFlicker(container: HTMLElement | null): (() => void) | null {
  if (!container) return null;
  const spans = Array.from(container.querySelectorAll<HTMLElement>("[data-glyph]"));
  if (spans.length === 0) return null;

  const target = spans[Math.floor(Math.random() * spans.length)];
  const original = target.dataset.glyph ?? target.textContent ?? "";
  if (!original || !/[A-Z]/.test(original)) return null;

  let ticks = 0;
  const maxTicks = 4;
  const id = window.setInterval(() => {
    ticks += 1;
    if (ticks >= maxTicks) {
      target.textContent = original;
      window.clearInterval(id);
    } else {
      target.textContent = UPPER_ALPHA[Math.floor(Math.random() * UPPER_ALPHA.length)];
    }
  }, 68);

  target.textContent = UPPER_ALPHA[Math.floor(Math.random() * UPPER_ALPHA.length)];
  return () => {
    window.clearInterval(id);
    target.textContent = original;
  };
}

/**
 * About Page — Silky GSAP Smooth Inertia Scroll
 * Exact functional match to Screen_Recording_2026-12-31_at_1.39.26_PM.mp4
 * + exact Figma layout (AP-About-S2-RealSite-1440x900):
 * - Section 1: OUR → STORY → OUR STORY hard-cut strobe + HELLO scramble
 * - Section 2: Single seamless Photo 01 rising straight from Hero bottom fold into 4 editorial rows:
 *   Row 1: (BUILT ON *)   ©2026 (re-rolling digit odometer)   [Photo 01 fast reel]
 *   Row 2: ↳ (scrubbed draw-on arrow)   [about-airflow.mp4 looping video]   “EXPERIENCE
 *   Row 3: DRIVEN BY”   [about-aseptic.mp4 looping video]   ✳ (scrubbed rotating asterisk)
 *   Row 4: [Photo 04 fast reel]   EXCELLENCE
 *   + single-letter glyph flicker on scroll-in & hover (exact EQP / XECOMES / KE micro-detail)
 * - Section 3: PLAY SHOWREEL scramble cue + peeking HD showreel montage video (click to expand)
 */
export function AboutPage({
  revealed = true,
  onGoHome,
  onOpenServices,
}: AboutPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [row1ReelIdx, setRow1ReelIdx] = useState(0);
  const [row4ReelIdx, setRow4ReelIdx] = useState(0);
  const [yearText, setYearText] = useState("©2026");
  const [reelOpen, setReelOpen] = useState(false);

  const spacerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const heroWordRef = useRef<HTMLHeadingElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const reelCueRef = useRef<HTMLSpanElement>(null);

  const s2Ref = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const arrowPathRef = useRef<SVGPathElement>(null);
  const arrowHeadRef = useRef<SVGPathElement>(null);
  const asteriskRef = useRef<SVGGElement>(null);
  const mediaParallaxRefs = useRef<(HTMLElement | null)[]>([]);
  const row1ImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const row4ImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const s3FrameRef = useRef<HTMLButtonElement>(null);

  const cancelCueScrambleRef = useRef<() => void>(() => {});
  const cancelReelCueRef = useRef<() => void>(() => {});
  const yearRolledRef = useRef(false);
  const reelCuePlayedRef = useRef(false);
  const rowFlickeredRef = useRef<boolean[]>([false, false, false, false]);
  const menuOpenRef = useRef(false);
  const reelOpenRef = useRef(false);

  menuOpenRef.current = menuOpen;
  reelOpenRef.current = reelOpen;

  const replayCueScramble = () => {
    const el = cueRef.current;
    if (!el) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    cancelCueScrambleRef.current();
    cancelCueScrambleRef.current = startScramble(
      el,
      CUE_LABEL,
      540,
      reducedMotion,
      true,
    );
  };

  const replayReelCue = useCallback(() => {
    const el = reelCueRef.current;
    if (!el) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    cancelReelCueRef.current();
    cancelReelCueRef.current = startScramble(
      el,
      REEL_CUE_LABEL,
      780,
      reducedMotion,
      true,
    );
  }, []);

  // Start cleanly at top of About page on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Close showreel lightbox on Escape
  useEffect(() => {
    if (!reelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reelOpen]);

  // Section 1 kinetic strobe + HELLO scramble
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      setWordIdx(HERO_SEQUENCE.length - 1);
      if (cueRef.current) cueRef.current.textContent = CUE_LABEL;
      if (reelCueRef.current) reelCueRef.current.textContent = REEL_CUE_LABEL;
      return;
    }

    if (!revealed) {
      setWordIdx(0);
      cancelCueScrambleRef.current();
      if (cueRef.current) cueRef.current.textContent = "";
      return;
    }

    const timers: number[] = [];

    setWordIdx(0);
    for (let i = 1; i < HERO_SEQUENCE.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setWordIdx(i);
        }, WORD_CUTS_MS[i]),
      );
    }

    cancelCueScrambleRef.current();
    cancelCueScrambleRef.current = startScramble(
      cueRef.current,
      CUE_LABEL,
      CUE_SCRAMBLE_MS,
      false,
      true,
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      cancelCueScrambleRef.current();
    };
  }, [revealed]);

  // Fast editorial hard-cut image reels on Row 1 & Row 4 (matches 00:05 -> 00:15 cadence)
  useEffect(() => {
    if (!revealed) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    const t1 = window.setInterval(() => {
      setRow1ReelIdx((prev) => (prev + 1) % ROW1_REEL.length);
    }, 760);

    const t4 = window.setInterval(() => {
      setRow4ReelIdx((prev) => (prev + 1) % ROW4_REEL.length);
    }, 980);

    return () => {
      window.clearInterval(t1);
      window.clearInterval(t4);
    };
  }, [revealed]);

  // Unified silky GSAP ticker smooth inertia scroll + ALL scrubbed choreography
  useEffect(() => {
    const spacer = spacerRef.current;
    const content = contentRef.current;
    const s2 = s2Ref.current;
    if (!spacer || !content || !s2) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const arrowBody = arrowPathRef.current;
    const arrowHead = arrowHeadRef.current;
    const bodyLen = arrowBody ? arrowBody.getTotalLength() : 200;
    const headLen = arrowHead ? arrowHead.getTotalLength() : 80;

    if (arrowBody) {
      arrowBody.style.strokeDasharray = `${bodyLen}`;
      arrowBody.style.strokeDashoffset = reducedMotion ? "0" : `${bodyLen}`;
    }
    if (arrowHead) {
      arrowHead.style.strokeDasharray = `${headLen}`;
      arrowHead.style.strokeDashoffset = reducedMotion ? "0" : `${headLen}`;
    }

    if (reducedMotion) {
      return;
    }

    // Keep native scrollbar spacer synced accurately to smooth-content height
    const syncHeight = () => {
      const h = content.getBoundingClientRect().height;
      spacer.style.height = `${Math.ceil(h)}px`;
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(content);
    window.addEventListener("resize", syncHeight);

    let yearRaf: number | null = null;
    const cleanupFlickers: Array<() => void> = [];

    const triggerYearRoll = () => {
      if (yearRolledRef.current) return;
      yearRolledRef.current = true;
      if (yearRaf !== null) cancelAnimationFrame(yearRaf);
      const start = performance.now();
      const dur = 820;
      const target = "2026";
      let lastSwap = 0;

      const step = (now: number) => {
        const p = clamp01((now - start) / dur);
        if (p >= 1) {
          setYearText("©2026");
          yearRaf = null;
          return;
        }
        if (now - lastSwap >= 44) {
          lastSwap = now;
          const settled = Math.floor(p * 4.2);
          let out = "©";
          for (let i = 0; i < 4; i++) {
            out += i < settled ? target[i] : String(Math.floor(Math.random() * 10));
          }
          setYearText(out);
        }
        yearRaf = requestAnimationFrame(step);
      };
      yearRaf = requestAnimationFrame(step);
    };

    let smoothY = window.scrollY;
    let lastTime = performance.now();

    const applyParallax = (el: HTMLElement | null, vpH: number, strength = 10) => {
      if (!el || !el.parentElement) return;
      const pRect = el.parentElement.getBoundingClientRect();
      const norm = clamp01((vpH - pRect.top) / (vpH + pRect.height));
      const shiftPct = (norm - 0.5) * -strength;
      el.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0) scale(1.13)`;
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Freeze smooth scroll smoothly while lightbox modal is open
      const targetY = reelOpenRef.current ? smoothY : window.scrollY;
      // Silky Lenis-grade exponential GSAP inertia damping (weighty, zero jitter!)
      const damp = 1 - Math.exp(-7.4 * dt);
      smoothY += (targetY - smoothY) * damp;
      if (Math.abs(targetY - smoothY) < 0.08) smoothY = targetY;

      content.style.transform = `translate3d(0, ${(-smoothY).toFixed(2)}px, 0)`;

      const vpH = Math.max(1, window.innerHeight);

      // 1. Hero OUR STORY subtle scale & depth recede
      const heroP = clamp01(smoothY / (vpH * 0.85));
      if (heroWordRef.current) {
        const scale = 1 - heroP * 0.065;
        const opacity = 1 - heroP * 0.52;
        const driftY = heroP * 54 - 22;
        heroWordRef.current.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        heroWordRef.current.style.opacity = opacity.toFixed(3);
      }

      // 2. Section 2 overall progress & ©2026 rolling odometer (re-arms when scrolled back up!)
      const s2Rect = s2.getBoundingClientRect();
      const s2Progress = clamp01((vpH - s2Rect.top) / (vpH * 1.4));

      if (s2Rect.top < vpH * 0.86 && s2Rect.bottom > 0) {
        triggerYearRoll();
      } else if (s2Rect.top > vpH * 0.96 || s2Rect.bottom < 0) {
        yearRolledRef.current = false;
      }

      // 3. Row 1 stays locked at y=0 so SINGLE Photo 01 peeks seamlessly behind footer at scrollY=0!
      // Rows 2–4 glide smoothly into position + fire one subtle random-glyph flicker on entry.
      for (let i = 0; i < 4; i++) {
        const row = rowRefs.current[i];
        if (!row) continue;
        const rRect = row.getBoundingClientRect();

        if (i > 0) {
          const localP = clamp01((vpH - rRect.top + 110) / (vpH * 0.58));
          const eased = easeOutCubic(localP);
          const y = (1 - eased) * (28 + i * 9);
          row.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
          row.style.opacity = `${(0.28 + eased * 0.72).toFixed(3)}`;
        }

        // Trigger crisp 1-letter flicker whenever row enters view cleanly (exact video micro-detail!)
        const inView = rRect.top < vpH * 0.86 && rRect.bottom > vpH * 0.14;
        if (inView && !rowFlickeredRef.current[i]) {
          rowFlickeredRef.current[i] = true;
          const cancel = triggerSingleGlyphFlicker(wordRefs.current[i]);
          if (cancel) cleanupFlickers.push(cancel);
        } else if (!inView && (rRect.top > vpH * 1.05 || rRect.bottom < -40)) {
          rowFlickeredRef.current[i] = false;
        }
      }

      // 4. Curved arrow draws smoothly in/out along stroke path scrubbed to scroll
      const row2El = rowRefs.current[1];
      if (arrowBody && arrowHead && row2El) {
        const r2Rect = row2El.getBoundingClientRect();
        const drawP = easeOutCubic(clamp01((vpH - r2Rect.top + 20) / (vpH * 0.52)));
        const headP = easeOutCubic(clamp01((drawP - 0.62) / 0.38));
        arrowBody.style.strokeDashoffset = `${(bodyLen * (1 - drawP)).toFixed(2)}`;
        arrowHead.style.strokeDashoffset = `${(headLen * (1 - headP)).toFixed(2)}`;
      }

      // 5. Continuous bi-directional scroll rotation on the 6-petal flower asterisk
      if (asteriskRef.current) {
        const deg = s2Progress * 220 + smoothY * 0.095;
        asteriskRef.current.setAttribute("transform", `rotate(${deg.toFixed(2)})`);
      }

      // 6. Synced inner filmstrip parallax across ALL photos, reels & looping videos
      row1ImgRefs.current.forEach((el) => applyParallax(el, vpH, 10));
      applyParallax(mediaParallaxRefs.current[1], vpH, 11);
      applyParallax(mediaParallaxRefs.current[2], vpH, 11);
      row4ImgRefs.current.forEach((el) => applyParallax(el, vpH, 10));

      // 7. Section 3 PLAY SHOWREEL scramble trigger + subtle scale lift on showreel video
      const s3Frame = s3FrameRef.current;
      if (s3Frame) {
        const s3Rect = s3Frame.getBoundingClientRect();
        const revealP = clamp01((vpH - s3Rect.top + 120) / (vpH * 0.72));
        const eased = easeOutCubic(revealP);
        s3Frame.style.transform = `translate3d(0, ${((1 - eased) * 28).toFixed(1)}px, 0) scale(${(0.95 + eased * 0.05).toFixed(4)})`;

        if (s3Rect.top < vpH * 1.06 && !reelCuePlayedRef.current) {
          reelCuePlayedRef.current = true;
          replayReelCue();
        } else if (s3Rect.top > vpH * 1.18) {
          reelCuePlayedRef.current = false;
        }
      }
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener("resize", syncHeight);
      if (yearRaf !== null) cancelAnimationFrame(yearRaf);
      cancelReelCueRef.current();
      cleanupFlickers.forEach((fn) => fn());
    };
  }, [replayReelCue]);

  const activeWord = HERO_SEQUENCE[wordIdx] ?? HERO_SEQUENCE[0];
  const isFinalWord = wordIdx === HERO_SEQUENCE.length - 1;

  return (
    <main
      className={`ap-about ${revealed ? "is-revealed" : ""}`}
      aria-label="About Ayush Pharma & Engineering"
    >
      {/* Native scroll height spacer driving silky GSAP smooth viewport */}
      <div ref={spacerRef} className="ap-about-spacer" aria-hidden="true" />

      {/* GPU-composited GSAP smooth-scroll viewport */}
      <div className="ap-about-viewport">
        <div ref={contentRef} className="ap-about-scroll-content">
          {/* =========================================
              SECTION 1 — KINETIC HERO (OUR STORY)
          ========================================= */}
          <section className="ap-about-hero" aria-label="Our Story introduction">
            <h1
              ref={heroWordRef}
              className="ap-about-word"
              aria-label="Our Story — Ayush Pharma and Engineering"
            >
              <span className="ap-sr-only">Our Story — Ayush Pharma &amp; Engineering</span>
              <span
                className={`ap-about-word-text ${isFinalWord ? "is-final" : ""}`}
                aria-hidden="true"
              >
                {activeWord}
              </span>
            </h1>

            {/* Bottom-center scrambling micro-label cue */}
            <span
              ref={cueRef}
              className="ap-about-cue"
              onMouseEnter={replayCueScramble}
            />
          </section>

          {/* =========================================
              SECTION 2 — EDITORIAL STATEMENT POSTER
              Overlaps Hero by 54px so SINGLE real Photo 01 peeks up seamlessly!
          ========================================= */}
          <section
            ref={s2Ref}
            className="ap-about-s2"
            aria-label="Built on experience, driven by excellence"
          >
            <div className="ap-s2-grid">
              {/* ROW 1: (BUILT ON *)   ©2026   [Photo 01 fast cycling reel] */}
              <div
                ref={(el) => {
                  rowRefs.current[0] = el;
                }}
                className="ap-s2-row ap-s2-row--1"
              >
                <p
                  ref={(el) => {
                    wordRefs.current[0] = el;
                  }}
                  className="ap-s2-line ap-s2-line--1"
                  onMouseEnter={() => triggerSingleGlyphFlicker(wordRefs.current[0])}
                >
                  <span className="ap-s2-paren">(</span>
                  <span className="ap-s2-serif">
                    <span data-glyph="B">B</span>
                    <span data-glyph="U">U</span>
                    <span data-glyph="I">I</span>
                  </span>
                  <span className="ap-s2-accent">
                    <span data-glyph="L">L</span>
                    <span data-glyph="T">T</span>
                  </span>
                  <span className="ap-s2-gap">
                    <span data-glyph="O">O</span>
                    <span data-glyph="N">N</span>
                  </span>
                  <span className="ap-s2-paren ap-s2-gap">*)</span>
                </p>

                <div className="ap-s2-r1-media">
                  <span className="ap-s2-year" aria-label="Year 2026">
                    {yearText}
                  </span>
                  <div className="ap-s2-photo ap-s2-photo--1">
                    {ROW1_REEL.map((src, idx) => (
                      <img
                        key={src}
                        ref={(el) => {
                          row1ImgRefs.current[idx] = el;
                        }}
                        src={src}
                        alt={idx === 0 ? "Airflow visualisation inside a sterile cleanroom" : ""}
                        className={`ap-s2-photo-img ap-s2-photo-reel ${row1ReelIdx === idx ? "is-active" : ""}`}
                        draggable={false}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* ROW 2: ↳   [about-airflow.mp4 looping video]   “EXPERIENCE */}
              <div
                ref={(el) => {
                  rowRefs.current[1] = el;
                }}
                className="ap-s2-row ap-s2-row--2"
              >
                <svg
                  className="ap-s2-arrow"
                  viewBox="0 0 156 156"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    ref={arrowPathRef}
                    d="M18 14 C18 78 60 122 140 130"
                    stroke="currentColor"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    ref={arrowHeadRef}
                    d="M118 106 L145 131 L112 147"
                    stroke="currentColor"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <div className="ap-s2-photo ap-s2-photo--2">
                  <video
                    ref={(el) => {
                      mediaParallaxRefs.current[1] = el;
                    }}
                    src="/assets/about/about-airflow.mp4"
                    poster="/assets/services/pure-steam.jpg"
                    className="ap-s2-photo-img"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    aria-label="Cleanroom airflow validation instrument calibration video"
                  />
                </div>

                <p
                  ref={(el) => {
                    wordRefs.current[1] = el;
                  }}
                  className="ap-s2-line ap-s2-line--2"
                  onMouseEnter={() => triggerSingleGlyphFlicker(wordRefs.current[1])}
                >
                  <span>“</span>
                  <span data-glyph="E">E</span>
                  <span className="ap-s2-serif" data-glyph="X">
                    X
                  </span>
                  <span className="ap-s2-accent">
                    <span data-glyph="P">P</span>
                    <span data-glyph="E">E</span>
                  </span>
                  <span data-glyph="R">R</span>
                  <span className="ap-s2-serif ap-s2-accent" data-glyph="I">
                    I
                  </span>
                  <span data-glyph="E">E</span>
                  <span data-glyph="N">N</span>
                  <span data-glyph="C">C</span>
                  <span data-glyph="E">E</span>
                </p>
              </div>

              {/* ROW 3: DRIVEN BY”   [about-aseptic.mp4 looping video]   ✳ */}
              <div
                ref={(el) => {
                  rowRefs.current[2] = el;
                }}
                className="ap-s2-row ap-s2-row--3"
              >
                <p
                  ref={(el) => {
                    wordRefs.current[2] = el;
                  }}
                  className="ap-s2-line ap-s2-line--3"
                  onMouseEnter={() => triggerSingleGlyphFlicker(wordRefs.current[2])}
                >
                  <span className="ap-s2-accent">
                    <span data-glyph="D">D</span>
                    <span className="ap-s2-serif" data-glyph="R">
                      R
                    </span>
                    <span data-glyph="I">I</span>
                    <span data-glyph="V">V</span>
                    <span data-glyph="E">E</span>
                    <span data-glyph="N">N</span>
                  </span>
                  <span className="ap-s2-gap">
                    <span data-glyph="B">B</span>
                    <span data-glyph="Y">Y</span>”
                  </span>
                </p>

                <div className="ap-s2-photo ap-s2-photo--3">
                  <video
                    ref={(el) => {
                      mediaParallaxRefs.current[2] = el;
                    }}
                    src="/assets/about/about-aseptic.mp4"
                    poster="/assets/services/cleanroom.jpg"
                    className="ap-s2-photo-img"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    aria-label="Sterile isolator aseptic filling line video"
                  />
                </div>

                <svg
                  className="ap-s2-asterisk"
                  viewBox="-64 -64 128 128"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <g ref={asteriskRef}>
                    <ellipse cx="0" cy="-31" rx="13" ry="27" />
                    <ellipse cx="0" cy="-31" rx="13" ry="27" transform="rotate(60)" />
                    <ellipse cx="0" cy="-31" rx="13" ry="27" transform="rotate(120)" />
                    <ellipse cx="0" cy="-31" rx="13" ry="27" transform="rotate(180)" />
                    <ellipse cx="0" cy="-31" rx="13" ry="27" transform="rotate(240)" />
                    <ellipse cx="0" cy="-31" rx="13" ry="27" transform="rotate(300)" />
                    <circle cx="0" cy="0" r="9.5" />
                  </g>
                </svg>
              </div>

              {/* ROW 4: [Photo 04 fast cycling reel]   EXCELLENCE */}
              <div
                ref={(el) => {
                  rowRefs.current[3] = el;
                }}
                className="ap-s2-row ap-s2-row--4"
              >
                <div className="ap-s2-photo ap-s2-photo--4">
                  {ROW4_REEL.map((src, idx) => (
                    <img
                      key={src}
                      ref={(el) => {
                        row4ImgRefs.current[idx] = el;
                      }}
                      src={src}
                      alt={idx === 0 ? "Aseptic process simulation engineers in cleanroom suits" : ""}
                      className={`ap-s2-photo-img ap-s2-photo-reel ${row4ReelIdx === idx ? "is-active" : ""}`}
                      draggable={false}
                    />
                  ))}
                </div>

                <p
                  ref={(el) => {
                    wordRefs.current[3] = el;
                  }}
                  className="ap-s2-line ap-s2-line--4"
                  onMouseEnter={() => triggerSingleGlyphFlicker(wordRefs.current[3])}
                >
                  <span data-glyph="E">E</span>
                  <span className="ap-s2-serif" data-glyph="X">
                    X
                  </span>
                  <span className="ap-s2-accent">
                    <span data-glyph="C">C</span>
                    <span data-glyph="E">E</span>
                  </span>
                  <span data-glyph="L">L</span>
                  <span data-glyph="L">L</span>
                  <span className="ap-s2-accent" data-glyph="E">
                    E
                  </span>
                  <span className="ap-s2-serif" data-glyph="N">
                    N
                  </span>
                  <span data-glyph="C">C</span>
                  <span data-glyph="E">E</span>
                </p>
              </div>
            </div>
          </section>

          {/* =========================================
              SECTION 3 — PLAY SHOWREEL CUE + VIDEO
              Exact match to 00:07.0 -> 00:07.667
          ========================================= */}
          <section className="ap-about-s3" aria-label="Company showreel">
            <button
              type="button"
              className="ap-s3-cue-btn"
              onClick={() => setReelOpen(true)}
              onMouseEnter={replayReelCue}
            >
              <span ref={reelCueRef} className="ap-s3-cue">
                {REEL_CUE_LABEL}
              </span>
            </button>

            <button
              ref={s3FrameRef}
              type="button"
              className="ap-s3-video-frame"
              data-card-idx={0}
              onClick={() => setReelOpen(true)}
              aria-label="Play Ayush Pharma & Engineering showreel"
            >
              <video
                src="/assets/about/about-showreel.mp4"
                poster="/assets/services/airflow.jpg"
                className="ap-s3-video"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
              />
              <span className="ap-s3-scrim" aria-hidden="true" />
              <img
                src="/assets/brand/ap-white.png"
                alt=""
                className="ap-s3-mark"
                aria-hidden="true"
                draggable={false}
              />
            </button>
          </section>
        </div>
      </div>

      {/* Fullscreen Showreel Lightbox */}
      {reelOpen && (
        <div
          className="ap-reel-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Ayush Pharma & Engineering Showreel"
          onClick={() => setReelOpen(false)}
        >
          <button
            type="button"
            className="ap-reel-close"
            onClick={() => setReelOpen(false)}
            aria-label="Close showreel"
          >
            CLOSE ×
          </button>
          <div
            className="ap-reel-inner"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src="/assets/about/about-showreel.mp4"
              className="ap-reel-player"
              controls
              autoPlay
              loop
              playsInline
            />
          </div>
        </div>
      )}

      {/* Shared top-right AP mark */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="light"
      />

      {/* Shared seamless morphing menu */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "services") onOpenServices(0);
        }}
      />

      {/* Live mix-blend-mode: difference trailing cursor (shows "Play Reel" over showreel!) */}
      <CustomCursor
        badgeText="Play Reel"
        cardSelector=".ap-s3-video-frame"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen || reelOpen}
      />

      {/* Fixed Minimal Bottom Bar */}
      <footer className="ap-about-bar">
        <div className="ap-about-bar-group">
          <span>© 2026</span>
          <span className="ap-hide-mobile">—</span>
          <span className="ap-hide-mobile">ISO 9001:2015</span>
          <span>|</span>
          <a href="tel:+919370111116">+91 93701 11116</a>
        </div>

        <div className="ap-about-bar-group">
          <a href="mailto:info@ayushpharmaeng.com">Email</a>
          <span>|</span>
          <span>Chhatrapati Sambhaji Nagar</span>
        </div>
      </footer>
    </main>
  );
}

export default AboutPage;
