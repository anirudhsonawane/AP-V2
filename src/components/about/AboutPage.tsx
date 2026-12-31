import { useEffect, useRef, useState } from "react";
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

const HERO_SEQUENCE = ["YOU", "ARE", "AT", "AYUSH"] as const;
const CUE_LABEL = "HELLO";
const STEP_SECONDS = 0.48;
const CUE_SCRAMBLE_MS = 1680;

/**
 * About Page — Step 1 (Hero only)
 * Matches the attached reference frame in AP-V2 Home (#f0ffff) × Transition (#26538d) colours:
 * - Smooth GSAP timeline: YOU → ARE → AT → AYUSH (stops permanently on AYUSH)
 * - Bottom-center HELLO scramble cue (hover replays)
 * - Shared CornerLogo, MorphMenu, CustomCursor, and minimal footer bar
 */
export function AboutPage({
  revealed = true,
  onGoHome,
  onOpenServices,
}: AboutPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);

  const wordRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const cancelCueRef = useRef<() => void>(() => {});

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

  useEffect(() => {
    const wordEl = wordRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      setWordIdx(HERO_SEQUENCE.length - 1);
      if (wordEl) gsap.set(wordEl, { opacity: 1, y: 0, scale: 1 });
      if (cueRef.current) cueRef.current.textContent = CUE_LABEL;
      return;
    }

    if (!revealed) {
      setWordIdx(0);
      if (wordEl) gsap.set(wordEl, { opacity: 0, y: 20, scale: 0.985 });
      cancelCueRef.current();
      if (cueRef.current) cueRef.current.textContent = "";
      return;
    }

    // Simultaneous bottom-center HELLO decode scramble
    cancelCueRef.current();
    cancelCueRef.current = startScramble(
      cueRef.current,
      CUE_LABEL,
      CUE_SCRAMBLE_MS,
      false,
      true,
    );

    // Smooth GSAP word sequence: YOU -> ARE -> AT -> AYUSH (stops at AYUSH)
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

  const activeWord = HERO_SEQUENCE[wordIdx] ?? HERO_SEQUENCE[0];
  const isFinalWord = wordIdx === HERO_SEQUENCE.length - 1;

  return (
    <main
      className={`ap-about ${revealed ? "is-revealed" : ""}`}
      aria-label="About Ayush Pharma & Engineering"
    >
      {/* Step 1 — Full-viewport centered hero */}
      <section className="ap-about-hero" aria-label="About introduction">
        <h1 className="ap-about-word" aria-label="Ayush Pharma and Engineering">
          <span className="ap-sr-only">Ayush Pharma &amp; Engineering</span>
          <span
            ref={wordRef}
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
