import { useEffect, useRef, useState } from "react";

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

/** Hard-cut strobe cadence (ms) settling permanently on OUR STORY */
const WORD_CUTS_MS = [0, 480, 960] as const;
const CUE_SCRAMBLE_MS = 1480;

/** Reel frames using AP-V2's existing /assets/services photos (hard-cut editorial cycling) */
const PEEK_REEL = [
  "/assets/services/airflow.jpg",
  "/assets/services/hvac.jpg",
  "/assets/services/gas-sampling.jpg",
] as const;

const ROW4_REEL = [
  "/assets/services/aseptic.jpg",
  "/assets/services/csv-validation.jpg",
  "/assets/services/cleanroom.jpg",
] as const;

const PEEK_CUTS_MS = [420, 780, 1140] as const;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * About Page — Hero + Section 2 Statement Poster
 * Matches attached Figma (AP-About-S2-RealSite-1440x900) & scroll recording (1.27.25 PM)
 * - Section 1 (Hero): OUR → STORY → OUR STORY hard-cut strobe, HELLO scramble, rising Photo 01 peek
 * - Section 2 (Statement): 4 asymmetric editorial rows:
 *   Row 1: (BUILT ON *)   ©2026 (digit roll)   [Photo 01 cycling reel]
 *   Row 2: ↳ (draw-on SVG)   [Photo 02]   “EXPERIENCE
 *   Row 3: DRIVEN BY”   [Photo 03]   ✳ (scroll-linked rotating flower asterisk)
 *   Row 4: [Photo 04 cycling reel]   EXCELLENCE
 * - Scroll-linked parallax on hero, rows, photos, arrow stroke, and rotating asterisk
 */
export function AboutPage({
  revealed = true,
  onGoHome,
  onOpenServices,
}: AboutPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [peekIdx, setPeekIdx] = useState(-1);
  const [row1ReelIdx, setRow1ReelIdx] = useState(0);
  const [row4ReelIdx, setRow4ReelIdx] = useState(0);
  const [yearText, setYearText] = useState("©2026");

  const pageRef = useRef<HTMLElement>(null);
  const heroWordRef = useRef<HTMLHeadingElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const s2Ref = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const arrowPathRef = useRef<SVGPathElement>(null);
  const arrowHeadRef = useRef<SVGPathElement>(null);
  const asteriskRef = useRef<SVGGElement>(null);
  const row1ImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const row4ImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const photoImgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const cancelCueScrambleRef = useRef<() => void>(() => {});
  const yearRolledRef = useRef(false);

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

  // Start at top of About page on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Section 1 kinetic strobe + HELLO scramble + peeking preview strip
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      setWordIdx(HERO_SEQUENCE.length - 1);
      setPeekIdx(PEEK_REEL.length - 1);
      if (cueRef.current) cueRef.current.textContent = CUE_LABEL;
      return;
    }

    if (!revealed) {
      setWordIdx(0);
      setPeekIdx(-1);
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

    PEEK_CUTS_MS.forEach((delay, idx) => {
      timers.push(
        window.setTimeout(() => {
          setPeekIdx(idx);
        }, delay),
      );
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      cancelCueScrambleRef.current();
    };
  }, [revealed]);

  // Crisp editorial hard-cut image reels on Row 1 & Row 4 (matches 00:03.2 -> 00:06.5)
  useEffect(() => {
    if (!revealed) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    const t1 = window.setInterval(() => {
      setRow1ReelIdx((prev) => (prev + 1) % PEEK_REEL.length);
    }, 1050);

    const t4 = window.setInterval(() => {
      setRow4ReelIdx((prev) => (prev + 1) % ROW4_REEL.length);
    }, 1350);

    return () => {
      window.clearInterval(t1);
      window.clearInterval(t4);
    };
  }, [revealed]);

  // Scroll-linked choreography: hero drift, row glide-in, arrow stroke-draw, photo parallax,
  // rotating 6-petal asterisk, and ©2026 rolling digit scramble (exact 1.27.25 PM physics)
  useEffect(() => {
    const s2 = s2Ref.current;
    if (!s2) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const arrowBody = arrowPathRef.current;
    const arrowHead = arrowHeadRef.current;
    const bodyLen = arrowBody ? arrowBody.getTotalLength() : 200;
    const headLen = arrowHead ? arrowHead.getTotalLength() : 80;

    if (reducedMotion) {
      if (arrowBody) {
        arrowBody.style.strokeDasharray = `${bodyLen}`;
        arrowBody.style.strokeDashoffset = "0";
      }
      if (arrowHead) {
        arrowHead.style.strokeDasharray = `${headLen}`;
        arrowHead.style.strokeDashoffset = "0";
      }
      return;
    }

    if (arrowBody) {
      arrowBody.style.strokeDasharray = `${bodyLen}`;
      arrowBody.style.strokeDashoffset = `${bodyLen}`;
    }
    if (arrowHead) {
      arrowHead.style.strokeDasharray = `${headLen}`;
      arrowHead.style.strokeDashoffset = `${headLen}`;
    }

    let yearTimer: number | null = null;

    const triggerYearRoll = () => {
      if (yearRolledRef.current) return;
      yearRolledRef.current = true;
      const start = performance.now();
      const dur = 760;
      const target = "2026";
      let lastTick = 0;

      const step = (now: number) => {
        const p = clamp01((now - start) / dur);
        if (p >= 1) {
          setYearText("©2026");
          yearTimer = null;
          return;
        }
        if (now - lastTick >= 46) {
          lastTick = now;
          const settledCount = Math.floor(p * 4.2);
          let out = "©";
          for (let i = 0; i < 4; i++) {
            out += i < settledCount ? target[i] : String(Math.floor(Math.random() * 10));
          }
          setYearText(out);
        }
        yearTimer = requestAnimationFrame(step);
      };
      yearTimer = requestAnimationFrame(step);
    };

    let rafId = 0;
    let smoothScroll = window.scrollY;

    const update = () => {
      const targetScroll = window.scrollY;
      smoothScroll += (targetScroll - smoothScroll) * 0.16;

      const vpH = Math.max(1, window.innerHeight);

      // Hero subtle scale & depth recede as Section 2 scrolls up
      const heroP = clamp01(smoothScroll / (vpH * 0.85));
      if (heroWordRef.current) {
        const scale = 1 - heroP * 0.06;
        const opacity = 1 - heroP * 0.32;
        heroWordRef.current.style.transform = `translate3d(0, ${(heroP * 48 - 22).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        heroWordRef.current.style.opacity = opacity.toFixed(3);
      }

      // Section 2 overall scroll progress (0 = top enters bottom of viewport, 1 = settled at top)
      const rect = s2.getBoundingClientRect();
      const s2Progress = clamp01((vpH - rect.top) / (vpH * 1.15));

      // Trigger ©2026 rolling odometer once Row 1 scrolls cleanly into view
      if (rect.top < vpH * 0.82) {
        triggerYearRoll();
      } else if (rect.top > vpH * 1.1) {
        yearRolledRef.current = false;
      }

      // Staggered subtle row parallax (creates exact fluid editorial arrival from 00:02.7 -> 00:05.8)
      const rowOffsets = [0, 0.09, 0.17, 0.24];
      for (let i = 0; i < rowOffsets.length; i++) {
        const row = rowRefs.current[i];
        if (!row) continue;
        const localP = clamp01((vpH - row.getBoundingClientRect().top + 120) / (vpH * 0.62));
        const eased = easeOutCubic(localP);
        const y = (1 - eased) * (34 + i * 10);
        row.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        row.style.opacity = `${(0.2 + eased * 0.8).toFixed(3)}`;
      }

      // Curved arrow draws cleanly along stroke path as Row 2 enters view
      const row2El = rowRefs.current[1];
      if (arrowBody && arrowHead && row2El) {
        const r2Rect = row2El.getBoundingClientRect();
        const drawP = easeOutCubic(clamp01((vpH - r2Rect.top) / (vpH * 0.55)));
        const headP = easeOutCubic(clamp01((drawP - 0.65) / 0.35));
        arrowBody.style.strokeDashoffset = `${(bodyLen * (1 - drawP)).toFixed(2)}`;
        arrowHead.style.strokeDashoffset = `${(headLen * (1 - headP)).toFixed(2)}`;
      }

      // Continuous scroll-linked rotation on the 6-petal flower asterisk (Row 3)
      if (asteriskRef.current) {
        const deg = s2Progress * 210 + smoothScroll * 0.08;
        asteriskRef.current.setAttribute(
          "transform",
          `rotate(${deg.toFixed(2)})`,
        );
      }

      // Subtle inner vertical filmstrip parallax inside each photo window (synced across all reel frames)
      const applyParallax = (el: HTMLImageElement | null) => {
        if (!el || !el.parentElement) return;
        const pRect = el.parentElement.getBoundingClientRect();
        const norm = clamp01((vpH - pRect.top) / (vpH + pRect.height));
        const shiftPct = (norm - 0.5) * -10;
        el.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0) scale(1.12)`;
      };
      row1ImgRefs.current.forEach(applyParallax);
      applyParallax(photoImgRefs.current[1]);
      applyParallax(photoImgRefs.current[2]);
      row4ImgRefs.current.forEach(applyParallax);

      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(rafId);
      if (yearTimer !== null) cancelAnimationFrame(yearTimer);
    };
  }, []);

  const activeWord = HERO_SEQUENCE[wordIdx] ?? HERO_SEQUENCE[0];
  const isFinalWord = wordIdx === HERO_SEQUENCE.length - 1;

  return (
    <main
      ref={pageRef}
      className={`ap-about ${revealed ? "is-revealed" : ""}`}
      aria-label="About Ayush Pharma & Engineering"
    >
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

        {/* Bottom-center scrambling micro-label cue (scrolls naturally up with hero) */}
        <span
          ref={cueRef}
          className="ap-about-cue"
          onMouseEnter={replayCueScramble}
        />

        {/* Bottom-right peeking strip aligned with Section 2 Photo 01 */}
        <div
          className={`ap-about-peek ${peekIdx >= 0 ? "is-visible" : ""}`}
          aria-hidden="true"
        >
          {PEEK_REEL.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt=""
              className={`ap-about-peek-img ${peekIdx === idx ? "is-active" : ""}`}
              draggable={false}
            />
          ))}
          <span className="ap-about-peek-scrim" />
        </div>
      </section>

      {/* =========================================
          SECTION 2 — EDITORIAL STATEMENT POSTER
          Exact Figma layout: AP-About-S2-RealSite-1440x900
      ========================================= */}
      <section
        ref={s2Ref}
        className="ap-about-s2"
        aria-label="Built on experience, driven by excellence"
      >
        <div className="ap-s2-grid">
          {/* ROW 1: (BUILT ON *)   ©2026   [Photo 01 cycling reel] */}
          <div
            ref={(el) => {
              rowRefs.current[0] = el;
            }}
            className="ap-s2-row ap-s2-row--1"
          >
            <p className="ap-s2-line ap-s2-line--1">
              <span className="ap-s2-paren">(</span>
              <span className="ap-s2-serif">BUI</span>
              <span className="ap-s2-accent">LT</span>
              <span className="ap-s2-gap">ON</span>
              <span className="ap-s2-paren ap-s2-gap">*)</span>
            </p>

            <div className="ap-s2-r1-media">
              <span className="ap-s2-year" aria-label="Year 2026">
                {yearText}
              </span>
              <div className="ap-s2-photo ap-s2-photo--1">
                {PEEK_REEL.map((src, idx) => (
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

          {/* ROW 2: ↳   [Photo 02]   “EXPERIENCE */}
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
              <img
                ref={(el) => {
                  photoImgRefs.current[1] = el;
                }}
                src="/assets/services/pure-steam.jpg"
                alt="Precision instrumentation for pharmaceutical validation testing"
                className="ap-s2-photo-img"
                draggable={false}
              />
            </div>

            <p className="ap-s2-line ap-s2-line--2">
              <span>“E</span>
              <span className="ap-s2-serif">X</span>
              <span className="ap-s2-accent">PE</span>
              <span>R</span>
              <span className="ap-s2-serif ap-s2-accent">I</span>
              <span>ENCE</span>
            </p>
          </div>

          {/* ROW 3: DRIVEN BY”   [Photo 03]   ✳ */}
          <div
            ref={(el) => {
              rowRefs.current[2] = el;
            }}
            className="ap-s2-row ap-s2-row--3"
          >
            <p className="ap-s2-line ap-s2-line--3">
              <span className="ap-s2-accent">D</span>
              <span className="ap-s2-serif ap-s2-accent">R</span>
              <span className="ap-s2-accent">IVEN</span>
              <span className="ap-s2-gap">BY”</span>
            </p>

            <div className="ap-s2-photo ap-s2-photo--3">
              <img
                ref={(el) => {
                  photoImgRefs.current[2] = el;
                }}
                src="/assets/services/cleanroom.jpg"
                alt="Sterile pharmaceutical cleanroom environment"
                className="ap-s2-photo-img"
                draggable={false}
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

          {/* ROW 4: [Photo 04 cycling reel]   EXCELLENCE */}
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

            <p className="ap-s2-line ap-s2-line--4">
              <span>E</span>
              <span className="ap-s2-serif">X</span>
              <span className="ap-s2-accent">CE</span>
              <span>LL</span>
              <span className="ap-s2-accent">E</span>
              <span className="ap-s2-serif">N</span>
              <span>CE</span>
            </p>
          </div>
        </div>
      </section>

      {/* Shared top-right AP mark (Azure Mist over deep midnight About canvas) */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="light"
      />

      {/* Shared seamless morphing menu (only crisp Azure Mist bars visible at rest) */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "services") onOpenServices(0);
        }}
      />

      {/* Shared live mix-blend-mode: difference trailing diamond cursor */}
      <CustomCursor
        badgeText=""
        cardSelector="[data-ap-about-card]"
        darkSurfaceSelector=".ap-morph-menu"
        suspended={menuOpen}
      />

      {/* Fixed Minimal Bottom Bar matching HomeShowcase & ServicesPage */}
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
