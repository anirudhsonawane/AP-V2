import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { startScramble } from "../../utils/scramble";
import { CornerLogo } from "../brand/CornerLogo";
import { CustomCursor } from "../cursor/CustomCursor";
import { MorphMenu } from "../menu/MorphMenu";
import "./AboutPage.css";

gsap.registerPlugin(ScrollTrigger);

interface AboutPageProps {
  /** Becomes true right as the curved wave transition begins peeling upward. */
  revealed?: boolean;
  /** Navigate back to home via curved wave transition. */
  onGoHome: () => void;
  /** Navigate to services via curved wave transition. */
  onOpenServices: (serviceIdx?: number) => void;
}

const HERO_SEQUENCE = ["YOU", "ARE", "AT", "AYUSH"] as const;
const CUE_LABEL = "HELLO";
const REEL_CUE_LABEL = "PLAY SHOWREEL";

/** Fast editorial hard-cut image reels matching reference recording */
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

const CAPABILITIES = [
  {
    title: "VALIDATION",
    items: [
      "Airflow Visualisation",
      "Cleanroom Qualification",
      "Thermal Mapping",
      "CSV & PLC Validation",
      "Data Integrity",
    ],
  },
  {
    title: "ASEPTIC & STERILITY",
    items: [
      "Media Fill Simulation",
      "Pure Steam Testing",
      "Autoclave Qualification",
      "Lyophilizer Mapping",
      "DHS Validation",
    ],
  },
  {
    title: "HVAC & UTILITIES",
    items: [
      "HVAC Validations",
      "Compressed Gas Sampling",
      "ISO 8573 Testing",
      "HEPA Filter Integrity",
      "Recovery Studies",
    ],
  },
  {
    title: "COMPLIANCE",
    items: [
      "EU GMP Annex 1",
      "US FDA 21 CFR Part 11",
      "ISO 14644 Standards",
      "EN 285 · HTM 2010",
      "ISO 9001:2015 Certified",
    ],
  },
] as const;

const UPPER_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Brief single-letter editorial glyph flicker (matches auge-xp.com EQP / XECOMES / KE).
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
 * About Page — Pure native scrolling + GSAP ScrollTrigger (exact auge-xp.com stack!)
 * Strictly AP-V2 Home (#f0ffff Azure Mist) × Transition (#26538d Dusk Blue):
 * - NO virtual-scroll wrapper, NO Lenis, NO fixed viewport trap
 * - Section 1 (Hero): GSAP timeline YOU → ARE → AT → AYUSH (stops at AYUSH) + HELLO scramble
 * - Section 2 (Statement Poster): Single real Photo 01 peeking seamlessly behind footer at scrollY=0,
 *   4 solid editorial rows, ScrollTrigger velocity skewY, ©2026 digit roll, scrubbed draw-on ↳ arrow,
 *   scrubbed bi-directional rotating ✳ asterisk, fast Photo 01 & Photo 04 reels, looping MP4 videos,
 *   inner filmstrip parallax, single-letter glyph flickers on enter & hover
 * - Section 3 (Showreel): PLAY SHOWREEL scramble + HD montage video ("Play" badge + lightbox)
 * - Section 4 (About Us — Curved Dusk Blue wave band): Scrubbed concave wave, scrambling headers,
 *   editorial bio, 2×2 capabilities, "View all Services" CTA
 * - Section 5 (Experience — Curved Azure Mist wave band): Monumental YEARS + rolling 14+ counter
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
  const [yearsCount, setYearsCount] = useState("14+");
  const [reelOpen, setReelOpen] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const heroWordRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const reelCueRef = useRef<HTMLSpanElement>(null);

  const s2Ref = useRef<HTMLElement>(null);
  const s3Ref = useRef<HTMLDivElement>(null);
  const s3FrameRef = useRef<HTMLButtonElement>(null);
  const s3VideoRef = useRef<HTMLVideoElement>(null);
  const s4Ref = useRef<HTMLElement>(null);
  const s4WavePathRef = useRef<SVGPathElement>(null);
  const s4EyebrowRef = useRef<HTMLSpanElement>(null);
  const s4CapTitleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const s5Ref = useRef<HTMLElement>(null);
  const s5WavePathRef = useRef<SVGPathElement>(null);

  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const arrowPathRef = useRef<SVGPathElement>(null);
  const arrowHeadRef = useRef<SVGPathElement>(null);
  const asteriskRef = useRef<SVGGElement>(null);
  const mediaBoxRefs = useRef<(HTMLDivElement | null)[]>([]);

  const cancelCueScrambleRef = useRef<() => void>(() => {});
  const cancelReelCueRef = useRef<() => void>(() => {});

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

  // Reset native scroll to top on mount & lock body overflow only when lightbox is open
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!reelOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [reelOpen]);

  // Section 1 — Smooth GSAP timeline: YOU → ARE → AT → AYUSH (stops at AYUSH) + HELLO scramble
  useEffect(() => {
    const wordEl = heroWordRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      setWordIdx(HERO_SEQUENCE.length - 1);
      if (wordEl) gsap.set(wordEl, { opacity: 1, y: 0, scale: 1 });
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

    cancelCueScrambleRef.current();
    cancelCueScrambleRef.current = startScramble(
      cueRef.current,
      CUE_LABEL,
      1680,
      false,
      true,
    );

    const tl = gsap.timeline();
    HERO_SEQUENCE.forEach((_, idx) => {
      tl.call(() => setWordIdx(idx), [], idx === 0 ? 0 : idx * 0.48);
      if (wordEl) {
        tl.fromTo(
          wordEl,
          { opacity: 0, y: 20, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.36,
            ease: "power3.out",
            overwrite: "auto",
          },
          idx === 0 ? 0 : idx * 0.48,
        );
      }
    });

    return () => {
      tl.kill();
      cancelCueScrambleRef.current();
    };
  }, [revealed]);

  // Fast editorial hard-cut image reels on Row 1 & Row 4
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

  // Pure native scroll powered by GSAP ScrollTrigger (exact auge-xp.com architecture!)
  useEffect(() => {
    const root = rootRef.current;
    const s2 = s2Ref.current;
    const s3 = s3Ref.current;
    const s4 = s4Ref.current;
    const s5 = s5Ref.current;
    if (!root || !s2 || !s3 || !s4 || !s5) return;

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

    if (reducedMotion) return;

    let yearRaf: number | null = null;
    let yearsRaf: number | null = null;
    const cleanupFns: Array<() => void> = [];

    const runYearRoll = () => {
      if (yearRaf !== null) cancelAnimationFrame(yearRaf);
      const start = performance.now();
      const dur = 820;
      const target = "2026";
      let lastSwap = 0;

      const step = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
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

    const runYearsRoll = () => {
      if (yearsRaf !== null) cancelAnimationFrame(yearsRaf);
      const start = performance.now();
      const dur = 1050;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = easeOutCubic(p);
        const val = Math.max(1, Math.round(1 + eased * 13));
        setYearsCount(p >= 1 ? "14+" : String(val).padStart(2, "0"));
        if (p < 1) {
          yearsRaf = requestAnimationFrame(step);
        } else {
          yearsRaf = null;
        }
      };
      yearsRaf = requestAnimationFrame(step);
    };

    const runS4Scrambles = () => {
      cleanupFns.push(startScramble(s4EyebrowRef.current, "ABOUT US", 680, false, true));
      CAPABILITIES.forEach((cap, idx) => {
        cleanupFns.push(
          startScramble(
            s4CapTitleRefs.current[idx],
            cap.title,
            720 + idx * 90,
            false,
            true,
          ),
        );
      });
    };

    const ctx = gsap.context(() => {
      // 1. Poster row ©2026 roll
      ScrollTrigger.create({
        trigger: s2,
        start: "top 86%",
        end: "bottom top",
        onEnter: runYearRoll,
        onEnterBack: runYearRoll,
      });

      // Elastic liquid wobble driven by real global ScrollTrigger velocity (pure GPU transforms, zero layout feedback!)
      const rowYTo = rowRefs.current
        .filter((el): el is HTMLDivElement => el !== null)
        .map((el) => gsap.quickTo(el, "y", { duration: 0.78, ease: "elastic.out(1, 0.44)" }));
      const wordSkewTo = wordRefs.current
        .filter((el): el is HTMLParagraphElement => el !== null)
        .map((el) => gsap.quickTo(el, "skewY", { duration: 0.72, ease: "elastic.out(1, 0.42)" }));
      const boxSkewTo = mediaBoxRefs.current
        .filter((el): el is HTMLDivElement => el !== null)
        .map((el) => gsap.quickTo(el, "skewY", { duration: 0.68, ease: "elastic.out(1, 0.45)" }));
      const boxScaleYTo = mediaBoxRefs.current
        .filter((el): el is HTMLDivElement => el !== null)
        .map((el) => gsap.quickTo(el, "scaleY", { duration: 0.65, ease: "elastic.out(1, 0.46)" }));

      let resetWobbleTimer: number | null = null;
      const rowFactors = [0.65, 1.0, 1.32, 1.6];
      const skewSigns = [1, -0.82, 0.9, -1.05];

      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const rawV = self.getVelocity();
          const norm = gsap.utils.clamp(-1, 1, rawV / 1700);
          const mag = Math.abs(norm);

          // Refined subtle elastic ripple (fluid, never jittery!)
          rowYTo.forEach((fn, i) => fn(norm * -12 * (rowFactors[i] ?? 1)));
          wordSkewTo.forEach((fn, i) => fn(norm * 1.65 * (skewSigns[i] ?? 1)));
          boxSkewTo.forEach((fn, i) => fn(norm * -1.1 * (skewSigns[i] ?? 1)));
          boxScaleYTo.forEach((fn) => fn(1 + mag * 0.025));

          // Liquid curved wave edge bows gently opposite scroll direction
          const sag = gsap.utils.clamp(-0.18, 0.22, norm * 0.18);
          if (s4WavePathRef.current) {
            gsap.killTweensOf(s4WavePathRef.current);
            s4WavePathRef.current.setAttribute(
              "d",
              `M0 1 L0 0.72 Q0.5 ${(0.18 + sag).toFixed(3)} 1 0.72 L1 1 Z`,
            );
          }
          if (s5WavePathRef.current) {
            gsap.killTweensOf(s5WavePathRef.current);
            s5WavePathRef.current.setAttribute(
              "d",
              `M0 1 L0 0.7 Q0.5 ${(0.2 + sag).toFixed(3)} 1 0.7 L1 1 Z`,
            );
          }

          if (resetWobbleTimer !== null) window.clearTimeout(resetWobbleTimer);
          resetWobbleTimer = window.setTimeout(() => {
            rowYTo.forEach((fn) => fn(0));
            wordSkewTo.forEach((fn) => fn(0));
            boxSkewTo.forEach((fn) => fn(0));
            boxScaleYTo.forEach((fn) => fn(1));
            if (s4WavePathRef.current) {
              gsap.to(s4WavePathRef.current, {
                attr: { d: "M0 1 L0 0.72 Q0.5 0.16 1 0.72 L1 1 Z" },
                duration: 0.95,
                ease: "elastic.out(1, 0.38)",
              });
            }
            if (s5WavePathRef.current) {
              gsap.to(s5WavePathRef.current, {
                attr: { d: "M0 1 L0 0.7 Q0.5 0.18 1 0.7 L1 1 Z" },
                duration: 0.95,
                ease: "elastic.out(1, 0.38)",
              });
            }
          }, 70);
        },
      });

      cleanupFns.push(() => {
        if (resetWobbleTimer !== null) window.clearTimeout(resetWobbleTimer);
      });

      // 2. Single-letter glyph flickers on each row as it scrolls into view
      rowRefs.current.forEach((row, idx) => {
        if (!row) return;
        ScrollTrigger.create({
          trigger: row,
          start: "top 86%",
          onEnter: () => {
            const cancel = triggerSingleGlyphFlicker(wordRefs.current[idx]);
            if (cancel) cleanupFns.push(cancel);
          },
          onEnterBack: () => {
            const cancel = triggerSingleGlyphFlicker(wordRefs.current[idx]);
            if (cancel) cleanupFns.push(cancel);
          },
        });
      });

      // 3. Curved ↳ arrow stroke-draw scrubbed directly with ScrollTrigger
      if (arrowBody && arrowHead && rowRefs.current[1]) {
        const arrowTl = gsap.timeline({
          scrollTrigger: {
            trigger: rowRefs.current[1],
            start: "top 88%",
            end: "top 34%",
            scrub: 0.6,
          },
        });
        arrowTl
          .to(arrowBody, { strokeDashoffset: 0, duration: 0.72, ease: "none" })
          .to(arrowHead, { strokeDashoffset: 0, duration: 0.28, ease: "none" }, 0.68);
      }

      // 4. 6-petal flower asterisk bi-directional rotation scrubbed with ScrollTrigger
      if (asteriskRef.current) {
        gsap.fromTo(
          asteriskRef.current,
          { rotation: 0, transformOrigin: "0 0" },
          {
            rotation: 260,
            transformOrigin: "0 0",
            ease: "none",
            scrollTrigger: {
              trigger: s2,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          },
        );
      }

      // 5. Inner vertical filmstrip parallax inside all 4 photo/video windows
      mediaBoxRefs.current.forEach((box) => {
        if (!box) return;
        const inner = box.querySelectorAll<HTMLElement>(".ap-s2-photo-img");
        if (inner.length === 0) return;
        gsap.fromTo(
          inner,
          { yPercent: -6, scale: 1.14 },
          {
            yPercent: 6,
            scale: 1.14,
            ease: "none",
            scrollTrigger: {
              trigger: box,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65,
            },
          },
        );
      });

      // 6. Seamless full-bleed Showreel pin inside the curved Dusk Blue band (exact 4.37.13 PM flow!)
      if (s3FrameRef.current && s3VideoRef.current) {
        gsap.fromTo(
          s3VideoRef.current,
          { scale: 1.09 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: s3,
              start: "top top",
              end: "+=45%",
              pin: true,
              scrub: 0.55,
              anticipatePin: 1,
            },
          },
        );
      }

      if (reelCueRef.current) {
        ScrollTrigger.create({
          trigger: reelCueRef.current,
          start: "top 92%",
          onEnter: replayReelCue,
          onEnterBack: replayReelCue,
        });
      }

      // 7. Section 4 ABOUT US scrambles + live top/bottom dark-band color inversion
      ScrollTrigger.create({
        trigger: s4,
        start: "top 84%",
        onEnter: runS4Scrambles,
        onEnterBack: runS4Scrambles,
      });

      ScrollTrigger.create({
        trigger: s4,
        start: "top 44px",
        end: "bottom 44px",
        toggleClass: { targets: root, className: "is-top-dark" },
      });

      ScrollTrigger.create({
        trigger: s4,
        start: "top bottom-=24px",
        end: "bottom bottom-=24px",
        toggleClass: { targets: root, className: "is-bottom-dark" },
      });

      // 8. Section 5 YEARS counter roll
      ScrollTrigger.create({
        trigger: s5,
        start: "top 88%",
        onEnter: runYearsRoll,
        onEnterBack: runYearsRoll,
      });
    }, root);

    // Ensure accurate trigger offsets after fonts settle
    const onFonts = () => ScrollTrigger.refresh();
    document.fonts?.ready?.then(onFonts);

    return () => {
      ctx.revert();
      if (yearRaf !== null) cancelAnimationFrame(yearRaf);
      if (yearsRaf !== null) cancelAnimationFrame(yearsRaf);
      cancelReelCueRef.current();
      cleanupFns.forEach((fn) => fn());
    };
  }, [replayReelCue]);

  const activeWord = HERO_SEQUENCE[wordIdx] ?? HERO_SEQUENCE[0];
  const isFinalWord = wordIdx === HERO_SEQUENCE.length - 1;

  return (
    <main
      ref={rootRef}
      className={`ap-about ${revealed ? "is-revealed" : ""}`}
      aria-label="About Ayush Pharma & Engineering"
    >
      {/* =========================================
          SECTION 1 — KINETIC HERO
          Home colour (#f0ffff) × Transition colour (#26538d)
          Smooth GSAP timeline: YOU → ARE → AT → AYUSH (stops at AYUSH)
      ========================================= */}
      <section className="ap-about-hero" aria-label="About Ayush Pharma and Engineering">
        <h1 className="ap-about-word" aria-label="Ayush Pharma and Engineering">
          <span className="ap-sr-only">Ayush Pharma &amp; Engineering</span>
          <span
            ref={heroWordRef}
            className={`ap-about-word-text ${isFinalWord ? "is-final" : ""}`}
            aria-hidden="true"
          >
            {activeWord}
          </span>
        </h1>

        <span
          ref={cueRef}
          className="ap-about-cue"
          onMouseEnter={replayCueScramble}
        />
      </section>

      {/* =========================================
          SECTION 2 — EDITORIAL STATEMENT POSTER
          Overlaps Hero by 54px: SINGLE real Photo 01 peeks up seamlessly!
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
              <div
                ref={(el) => {
                  mediaBoxRefs.current[0] = el;
                }}
                className="ap-s2-photo ap-s2-photo--1"
              >
                {ROW1_REEL.map((src, idx) => (
                  <img
                    key={src}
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

            <div
              ref={(el) => {
                mediaBoxRefs.current[1] = el;
              }}
              className="ap-s2-photo ap-s2-photo--2"
            >
              <video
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

            <div
              ref={(el) => {
                mediaBoxRefs.current[2] = el;
              }}
              className="ap-s2-photo ap-s2-photo--3"
            >
              <video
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
            <div
              ref={(el) => {
                mediaBoxRefs.current[3] = el;
              }}
              className="ap-s2-photo ap-s2-photo--4"
            >
              {ROW4_REEL.map((src, idx) => (
                <img
                  key={src}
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
          {/* Centered PLAY SHOWREEL cue directly below Row 4 on the same canvas */}
          <div className="ap-s2-reel-cue">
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
          </div>
        </div>
      </section>

      {/* =========================================
          SECTIONS 3 & 4 — ONE CONTINUOUS CURVED DUSK BLUE BAND
          Matches 4.37.13 PM 00:04 -> 00:09 exactly:
          Curved top edge -> Full-bleed Showreel -> ABOUT US + 2×2 Capabilities
      ========================================= */}
      <section ref={s4Ref} className="ap-about-s4" aria-label="Showreel and About Us">
        <svg
          className="ap-wave-cap ap-wave-cap--dusk"
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            ref={s4WavePathRef}
            fill="#26538d"
            d="M0 1 L0 0.72 Q0.5 0.16 1 0.72 L1 1 Z"
          />
        </svg>

        {/* Pinned full-bleed Showreel stage seamlessly inside the curved band */}
        <div ref={s3Ref} className="ap-s3-stage">
          <button
            ref={s3FrameRef}
            type="button"
            className="ap-s3-video-frame"
            data-card-idx={0}
            onClick={() => setReelOpen(true)}
            aria-label="Play Ayush Pharma & Engineering showreel"
          >
            <video
              ref={s3VideoRef}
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
            <div className="ap-s3-overlay" aria-hidden="true">
              <img
                src="/assets/brand/ap-white.png"
                alt=""
                className="ap-s3-mark"
                draggable={false}
              />
              <span className="ap-s3-title">AYUSH</span>
              <span className="ap-s3-sub">Engineering</span>
            </div>
          </button>
        </div>

        {/* ABOUT US + 2×2 Capabilities + View all Services */}
        <div className="ap-s4-inner">
          <div className="ap-s4-left">
            <span ref={s4EyebrowRef} className="ap-s4-eyebrow">
              ABOUT US
            </span>
            <p className="ap-s4-bio">
              AYUSH PHARMA &amp; ENGINEERING© is an ISO 9001:2015 certified CQV
              &amp; validation partner delivering cleanroom qualification,
              sterility assurance, and regulatory compliance across India since
              2012.
            </p>
          </div>

          <div className="ap-s4-right">
            <div className="ap-s4-caps">
              {CAPABILITIES.map((cap, idx) => (
                <div key={cap.title} className="ap-s4-cap">
                  <h2
                    ref={(el) => {
                      s4CapTitleRefs.current[idx] = el;
                    }}
                    className="ap-s4-cap-title"
                  >
                    {cap.title}
                  </h2>
                  <ul className="ap-s4-cap-list">
                    {cap.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="ap-s4-cta"
              onClick={() => onOpenServices(0)}
            >
              View all Services
            </button>
          </div>
        </div>
      </section>

      {/* =========================================
          SECTION 5 — EXPERIENCE ROLLING COUNTER
          Curved Home Colour (#f0ffff Azure Mist) wave band
      ========================================= */}
      <section ref={s5Ref} className="ap-about-s5" aria-label="Experience highlights">
        <svg
          className="ap-wave-cap ap-wave-cap--mist"
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            ref={s5WavePathRef}
            fill="#f0ffff"
            d="M0 1 L0 0.7 Q0.5 0.18 1 0.7 L1 1 Z"
          />
        </svg>

        <div className="ap-s5-inner">
          <div className="ap-s5-headline">
            <span className="ap-s5-word">YEARS</span>
            <span className="ap-s5-count" aria-label="14 plus years of experience">
              {yearsCount}
            </span>
          </div>
        </div>
      </section>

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
          <div className="ap-reel-inner" onClick={(e) => e.stopPropagation()}>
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

      {/* Adaptive top-right AP mark (flips Dusk Blue <-> Azure Mist over curved wave!) */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="adaptive"
      />

      {/* Shared seamless morphing menu (matches Home page Dusk Blue box) */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "services") onOpenServices(0);
        }}
      />

      {/* Live mix-blend-mode: difference trailing cursor (shows "Play" badge over showreel!) */}
      <CustomCursor
        badgeText="Play"
        cardSelector=".ap-s3-video-frame"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen || reelOpen}
      />

      {/* Fixed Minimal Bottom Bar (auto-flips Dusk Blue <-> Azure Mist over Section 4!) */}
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
