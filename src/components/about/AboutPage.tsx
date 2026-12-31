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
const STEP_SECONDS = 0.48;
const CUE_SCRAMBLE_MS = 1680;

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

/** Single-letter random glyph flicker (matches 00:03.5 WHP / EQP / XECOMES in recording) */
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
 * About Page — Step 1 (Hero) + Step 2 (Statement Poster)
 * Home colour (#f0ffff Azure Mist) × Transition colour (#26538d Dusk Blue)
 * Native scrolling + GSAP ScrollTrigger (exact auge-xp.com architecture):
 * - Step 1: Smooth GSAP timeline YOU → ARE → AT → AYUSH (stops at AYUSH) + HELLO scramble
 * - Step 2: Single continuous Photo 01 peeking 54px behind footer at scrollY=0,
 *   4 asymmetric editorial rows matching AP-About-S2-RealSite-1440x900:
 *   Row 1: (BUILT ON *)   ©2026 (digit roll)   [Photo 01 fast reel]
 *   Row 2: ↳ (draw-on SVG)   [about-airflow.mp4 looping video]   “EXPERIENCE
 *   Row 3: DRIVEN BY”   [about-aseptic.mp4 looping video]   ✳ (rotating asterisk)
 *   Row 4: [Photo 04 fast reel]   EXCELLENCE
 *   + subtle velocity lens-tilt settling dead-flat at rest + single-letter glyph flickers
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

  const rootRef = useRef<HTMLElement>(null);
  const heroWordRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const s2Ref = useRef<HTMLElement>(null);
  const s3Ref = useRef<HTMLElement>(null);
  const s3FrameRef = useRef<HTMLButtonElement>(null);
  const s3VideoRef = useRef<HTMLVideoElement>(null);
  const s3SplitRef = useRef<HTMLDivElement>(null);
  const s4Ref = useRef<HTMLElement>(null);
  const s4EyebrowRef = useRef<HTMLSpanElement>(null);
  const s4CapTitleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const reelCueRef = useRef<HTMLSpanElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const mediaBoxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const arrowPathRef = useRef<SVGPathElement>(null);
  const arrowHeadRef = useRef<SVGPathElement>(null);
  const asteriskRef = useRef<SVGGElement>(null);
  const cancelCueRef = useRef<() => void>(() => {});
  const cancelReelCueRef = useRef<() => void>(() => {});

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

  const replayCueScramble = () => {
    const el = cueRef.current;
    if (!el) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    cancelCueRef.current();
    cancelCueRef.current = startScramble(
      el,
      CUE_LABEL,
      540,
      reducedMotion,
      true,
    );
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Lock body scroll only while fullscreen showreel lightbox is open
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

  // Step 1 — Smooth GSAP hero sequence: YOU → ARE → AT → AYUSH (stops at AYUSH)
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
      if (wordEl) gsap.set(wordEl, { opacity: 0, y: 20, scale: 0.985 });
      cancelCueRef.current();
      if (cueRef.current) cueRef.current.textContent = "";
      return;
    }

    cancelCueRef.current();
    cancelCueRef.current = startScramble(
      cueRef.current,
      CUE_LABEL,
      CUE_SCRAMBLE_MS,
      false,
      true,
    );

    const tl = gsap.timeline();
    HERO_SEQUENCE.forEach((_, idx) => {
      const startAt = idx * STEP_SECONDS;
      tl.call(() => setWordIdx(idx), [], startAt);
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
          startAt,
        );
      }
    });

    return () => {
      tl.kill();
      cancelCueRef.current();
    };
  }, [revealed]);

  // Fast hard-cut image reels on Row 1 & Row 4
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

  // Step 2 — Native scroll + GSAP ScrollTrigger
  useEffect(() => {
    const root = rootRef.current;
    const s2 = s2Ref.current;
    if (!root || !s2) return;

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

    const ctx = gsap.context(() => {
      // 1. Subtle velocity skew/lens lean on fast scroll (matches 00:01.0 -> 00:02.5, dead-flat at rest!)
      const heroSkewTo = heroWordRef.current
        ? gsap.quickTo(heroWordRef.current, "skewX", { duration: 0.45, ease: "power3.out" })
        : null;
      const wordSkewTo = wordRefs.current
        .filter((el): el is HTMLParagraphElement => el !== null)
        .map((el) => gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3.out" }));

      let settleTimer: number | null = null;
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const norm = gsap.utils.clamp(-1, 1, self.getVelocity() / 2200);
          heroSkewTo?.(norm * -2.6);
          wordSkewTo.forEach((fn, i) => fn(norm * (i % 2 === 0 ? -1.8 : 1.5)));

          if (settleTimer !== null) window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(() => {
            heroSkewTo?.(0);
            wordSkewTo.forEach((fn) => fn(0));
          }, 80);
        },
      });

      // 2. ©2026 rolling digits on enter / re-enter
      ScrollTrigger.create({
        trigger: s2,
        start: "top 88%",
        onEnter: runYearRoll,
        onEnterBack: runYearRoll,
      });

      // 3. Single-letter glyph flickers on each row entering view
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

      // 4. Curved ↳ arrow stroke-draw scrubbed directly with ScrollTrigger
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

      // 5. 6-petal flower asterisk bi-directional rotation scrubbed with ScrollTrigger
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

      // 6. Subtle inner vertical filmstrip parallax inside all 4 photo/video windows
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

      // 7. Step 3 — PLAY SHOWREEL scramble + inner video parallax + bottom bar color flip
      if (reelCueRef.current) {
        ScrollTrigger.create({
          trigger: reelCueRef.current,
          start: "top 92%",
          onEnter: replayReelCue,
          onEnterBack: replayReelCue,
        });
      }

      if (s3FrameRef.current && s3VideoRef.current) {
        gsap.fromTo(
          s3VideoRef.current,
          { yPercent: -5, scale: 1.1 },
          {
            yPercent: 5,
            scale: 1.1,
            ease: "none",
            scrollTrigger: {
              trigger: s3FrameRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65,
            },
          },
        );
      }

      if (s3SplitRef.current && s4Ref.current) {
        // Flip bottom footer bar over the continuous Dusk Blue zone (Showreel bottom + About Us)
        ScrollTrigger.create({
          trigger: s3SplitRef.current,
          endTrigger: s4Ref.current,
          start: "top bottom-=24px",
          end: "bottom bottom-=24px",
          toggleClass: { targets: root, className: "is-bottom-dark" },
        });

        // Flip top-right AP mark to Azure Mist once the Dusk Blue band reaches the top
        ScrollTrigger.create({
          trigger: s3SplitRef.current,
          endTrigger: s4Ref.current,
          start: "top 44px",
          end: "bottom 44px",
          toggleClass: { targets: root, className: "is-top-dark" },
        });
      }

      // 8. Step 4 — Scramble ABOUT US eyebrow & 2×2 capability titles on enter / re-enter
      if (s4Ref.current) {
        const runS4Scrambles = () => {
          cleanupFns.push(
            startScramble(s4EyebrowRef.current, "ABOUT US", 680, false, true),
          );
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

        ScrollTrigger.create({
          trigger: s4Ref.current,
          start: "top 82%",
          onEnter: runS4Scrambles,
          onEnterBack: runS4Scrambles,
        });
      }

      cleanupFns.push(() => {
        if (settleTimer !== null) window.clearTimeout(settleTimer);
      });
    }, root);

    document.fonts?.ready?.then(() => ScrollTrigger.refresh());

    return () => {
      ctx.revert();
      if (yearRaf !== null) cancelAnimationFrame(yearRaf);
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
      {/* Step 1 — Full-viewport centered hero */}
      <section className="ap-about-hero" aria-label="About introduction">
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

      {/* Step 2 — Editorial Statement Poster (Photo 01 peeks 54px up into Hero bottom fold!) */}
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
        </div>
      </section>

      {/* Step 3 — Split-Band Showreel Section (exact 5.12 PM screenshot match) */}
      <section ref={s3Ref} className="ap-about-s3" aria-label="Company showreel">
        {/* Bottom-half Dusk Blue split horizon right across the vertical middle of the frame */}
        <div ref={s3SplitRef} className="ap-s3-split-bg" aria-hidden="true" />

        <div className="ap-s3-inner">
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

            <p className="ap-s3-caption" aria-hidden="true">
              AYUSH PHARMA &amp; ENGINEERING© IS AN ISO 9001:2015 CERTIFIED CQV &amp;
              VALIDATION
              <br />
              PARTNER DELIVERING PRECISION STERILE COMPLIANCE ACROSS INDIA SINCE
              2012.
            </p>
          </button>
        </div>
      </section>

      {/* Step 4 — About Us & 2×2 Capabilities (seamless Dusk Blue continuation below Showreel) */}
      <section ref={s4Ref} className="ap-about-s4" aria-label="About Us and capabilities">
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

      {/* Shared top-right AP mark (returns home via curved HOME transition) */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="adaptive"
      />

      {/* Shared morphing menu (exact Home page Dusk Blue box) */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "services") onOpenServices(0);
        }}
      />

      {/* Shared live mix-blend-mode: difference trailing diamond cursor ("Play" badge on showreel) */}
      <CustomCursor
        badgeText="Play"
        cardSelector=".ap-s3-video-frame"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen || reelOpen}
      />

      {/* Minimal Bottom Bar matching HomeShowcase & ServicesPage */}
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
