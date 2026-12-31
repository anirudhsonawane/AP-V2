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

/** Exact frame-matched hard-cut cadence (ms) settling permanently on OUR STORY */
const WORD_CUTS_MS = [0, 480, 960] as const;
const CUE_SCRAMBLE_MS = 1480;

/** Subtle peeking preview frames behind the bottom-right footer bar */
const PEEK_IMAGES = [
  "/assets/services/airflow.jpg",
  "/assets/services/aseptic.jpg",
  "/assets/services/cleanroom.jpg",
] as const;

const PEEK_CUTS_MS = [420, 780, 1140] as const;

/**
 * About Page Hero (exact auge-xp.com/about recording match in Dusk Blue × Azure Mist):
 * - Monumental crisp hard-cut word strobe: OUR → STORY → OUR STORY
 * - Simultaneous bottom-center glyph-scramble micro-label settling on HELLO
 * - Subtle bottom-right rising preview strip peeking beneath the legal footer
 * - Shared CRT-glitch CornerLogo (light tone), seamless MorphMenu, and difference CustomCursor
 */
export function AboutPage({
  revealed = true,
  onGoHome,
  onOpenServices,
}: AboutPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [peekIdx, setPeekIdx] = useState(-1);

  const cueRef = useRef<HTMLSpanElement>(null);
  const cancelCueScrambleRef = useRef<() => void>(() => {});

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

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      setWordIdx(HERO_SEQUENCE.length - 1);
      setPeekIdx(PEEK_IMAGES.length - 1);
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

    // Crisp editorial hard-cut strobe: OUR -> STORY -> OUR STORY
    setWordIdx(0);
    for (let i = 1; i < HERO_SEQUENCE.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setWordIdx(i);
        }, WORD_CUTS_MS[i]),
      );
    }

    // Simultaneous bottom-center micro-label decode settling right after OUR STORY lands
    cancelCueScrambleRef.current();
    cancelCueScrambleRef.current = startScramble(
      cueRef.current,
      CUE_LABEL,
      CUE_SCRAMBLE_MS,
      false,
      true,
    );

    // Subtle bottom-right preview strip stepping upward behind the footer bar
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

  const activeWord = HERO_SEQUENCE[wordIdx] ?? HERO_SEQUENCE[0];
  const isFinalWord = wordIdx === HERO_SEQUENCE.length - 1;

  return (
    <main
      className={`ap-about ${revealed ? "is-revealed" : ""}`}
      aria-label="About Ayush Pharma & Engineering"
    >
      {/* Monumental centered kinetic hero wordmark */}
      <section className="ap-about-stage" aria-label="Introduction">
        <h1 className="ap-about-word" aria-label="Our Story — Ayush Pharma and Engineering">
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

      {/* Subtle bottom-right next-section preview peek beneath footer bar */}
      <div
        className={`ap-about-peek ${peekIdx >= 0 ? "is-visible" : ""}`}
        aria-hidden="true"
      >
        {PEEK_IMAGES.map((src, idx) => (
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

      {/* Shared top-right AP mark (Azure Mist over Dusk Blue canvas) */}
      <CornerLogo
        onClick={onGoHome}
        ariaLabel="Back to home"
        title="Home"
        tone="light"
      />

      {/* Shared seamless Dusk Blue morphing menu (only crisp Azure Mist bars visible at rest) */}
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
