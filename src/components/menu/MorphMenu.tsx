import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

import { startScramble } from "../../utils/scramble";
import "./MorphMenu.css";

export interface MorphMenuProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (target: "services" | "about") => void;
}

const CLOSED_CLIP = { top: 166, left: 196, radius: 3 };
const OPEN_CLIP = { top: 0, left: 0, radius: 6 };

const ITEMS: {
  id: "services" | "about" | "contact";
  label: string;
  href?: string;
}[] = [
  { id: "services", label: "Services" },
  { id: "about", label: "About" },
  { id: "contact", label: "Let’s talk", href: "mailto:info@ayushpharmaeng.com" },
];

/**
 * Single morphing Dusk Blue menu box driven by interruptible GSAP timelines
 * on GPU-composited clip-path (zero layout reflow) with dual-layer color-split
 * slide-in wipe + synced glyph scramble.
 */
export function MorphMenu({
  isOpen,
  onOpenChange,
  onNavigate,
}: MorphMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const barTopRef = useRef<HTMLSpanElement>(null);
  const barBottomRef = useRef<HTMLSpanElement>(null);
  const baseRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const clipStateRef = useRef({ ...CLOSED_CLIP });
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const hasMountedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const cancelScrambleRef = useRef<() => void>(() => {});

  const resetLabel = (idx: number) => {
    const label = ITEMS[idx]?.label ?? "";
    const base = baseRefs.current[idx];
    const overlay = overlayRefs.current[idx];
    if (base) base.textContent = label;
    if (overlay) overlay.textContent = label;
  };

  // GPU-composited GSAP open/close timeline (interruptible mid-flight from exact live state)
  useEffect(() => {
    const panel = panelRef.current;
    const group = groupRef.current;
    const barTop = barTopRef.current;
    const barBottom = barBottomRef.current;
    if (!panel || !group || !barTop || !barBottom) return;

    const applyClip = () => {
      const { top, left, radius } = clipStateRef.current;
      const val = `inset(${top.toFixed(1)}px 0px 0px ${left.toFixed(1)}px round ${radius.toFixed(1)}px)`;
      panel.style.clipPath = val;
      panel.style.setProperty("-webkit-clip-path", val);
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    tlRef.current?.kill();

    // Set crisp initial closed/open state immediately on first mount without animating
    if (!hasMountedRef.current || reducedMotion) {
      hasMountedRef.current = true;
      clipStateRef.current = isOpen ? { ...OPEN_CLIP } : { ...CLOSED_CLIP };
      applyClip();
      gsap.set(group, {
        autoAlpha: isOpen ? 1 : 0,
        x: isOpen ? 0 : 20,
      });
      gsap.set([barTop, barBottom], {
        scaleX: isOpen ? 0 : 1,
        autoAlpha: isOpen ? 0 : 1,
        transformOrigin: isOpen ? "right center" : "left center",
      });
      return;
    }

    const tl = gsap.timeline();
    tlRef.current = tl;

    if (isOpen) {
      tl.set([barTop, barBottom], { transformOrigin: "right center" }, 0)
        .to(
          [barTop, barBottom],
          {
            scaleX: 0,
            autoAlpha: 0,
            duration: 0.16,
            ease: "power2.in",
            stagger: 0.03,
          },
          0,
        )
        .to(
          clipStateRef.current,
          {
            ...OPEN_CLIP,
            duration: 0.62,
            ease: "expo.out",
            onUpdate: applyClip,
          },
          0.02,
        )
        .to(
          group,
          {
            autoAlpha: 1,
            x: 0,
            duration: 0.56,
            ease: "expo.out",
          },
          0.05,
        );
    } else {
      tl.to(
        group,
        {
          autoAlpha: 0,
          x: 16,
          duration: 0.22,
          ease: "power3.in",
        },
        0,
      )
        .to(
          clipStateRef.current,
          {
            ...CLOSED_CLIP,
            duration: 0.44,
            ease: "power4.inOut",
            onUpdate: applyClip,
          },
          0.04,
        )
        .set([barTop, barBottom], { transformOrigin: "left center" }, 0.26)
        .to(
          [barTop, barBottom],
          {
            scaleX: 1,
            autoAlpha: 1,
            duration: 0.28,
            ease: "expo.out",
            stagger: 0.055,
          },
          0.28,
        );
    }

    return () => {
      tl.kill();
    };
  }, [isOpen]);

  // Clear highlight & restore labels whenever menu closes
  useEffect(() => {
    if (!isOpen) {
      setHoveredIdx(null);
      cancelScrambleRef.current();
      cancelScrambleRef.current = () => {};
      ITEMS.forEach((_, i) => resetLabel(i));
    }
  }, [isOpen]);

  // Keep both base (Azure Mist) & overlay (Dusk Blue on Azure Mist wipe) perfectly synced
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    cancelScrambleRef.current();
    cancelScrambleRef.current = () => {};

    if (hoveredIdx === null) return;

    const item = ITEMS[hoveredIdx];
    const baseEl = baseRefs.current[hoveredIdx];
    const overlayEl = overlayRefs.current[hoveredIdx];

    cancelScrambleRef.current = startScramble(
      baseEl,
      item.label,
      380,
      reducedMotion,
      false,
      overlayEl,
    );

    const activeIdx = hoveredIdx;
    return () => {
      cancelScrambleRef.current();
      cancelScrambleRef.current = () => {};
      resetLabel(activeIdx);
    };
  }, [hoveredIdx]);

  // Outside click / Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        onOpenChange(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    return () => {
      cancelScrambleRef.current();
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleLinkClick = (id: "services" | "about" | "contact") => {
    onOpenChange(false);
    if (id === "services" || id === "about") {
      onNavigate?.(id);
    }
  };

  const renderLabelLayers = (label: string, idx: number) => (
    <>
      <span
        ref={(el) => {
          baseRefs.current[idx] = el;
        }}
        className="ap-morph-base"
      >
        {label}
      </span>
      <span
        ref={(el) => {
          overlayRefs.current[idx] = el;
        }}
        className="ap-morph-overlay"
        aria-hidden="true"
      >
        {label}
      </span>
    </>
  );

  return (
    <div
      ref={menuRef}
      className={`ap-morph-menu ${isOpen ? "is-open" : ""}`}
      onPointerEnter={(event) => {
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        if (event.pointerType === "mouse") onOpenChange(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        setHoveredIdx(null);
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
        }
        closeTimerRef.current = window.setTimeout(() => {
          onOpenChange(false);
          closeTimerRef.current = null;
        }, 90);
      }}
    >
      <div ref={panelRef} className="ap-morph-panel">
        <nav
          className="ap-morph-nav"
          aria-label="Primary navigation"
          aria-hidden={!isOpen}
        >
          <div
            ref={groupRef}
            className="ap-morph-group"
            onPointerLeave={() => setHoveredIdx(null)}
          >
            {ITEMS.map((item, idx) =>
              item.href ? (
                <a
                  key={item.id}
                  href={item.href}
                  className={`ap-morph-link ${hoveredIdx === idx ? "is-active" : ""}`}
                  tabIndex={isOpen ? 0 : -1}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() =>
                    setHoveredIdx((curr) => (curr === idx ? null : curr))
                  }
                  onClick={() => handleLinkClick(item.id)}
                >
                  {renderLabelLayers(item.label, idx)}
                </a>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  className={`ap-morph-link ${hoveredIdx === idx ? "is-active" : ""}`}
                  tabIndex={isOpen ? 0 : -1}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() =>
                    setHoveredIdx((curr) => (curr === idx ? null : curr))
                  }
                  onClick={() => handleLinkClick(item.id)}
                >
                  {renderLabelLayers(item.label, idx)}
                </button>
              ),
            )}
          </div>
        </nav>
      </div>

      <button
        type="button"
        className="ap-morph-trigger"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        onClick={() => onOpenChange(!isOpen)}
      >
        <span className="ap-morph-bars" aria-hidden="true">
          <span
            ref={barTopRef}
            className="ap-morph-bar ap-morph-bar--top"
          />
          <span
            ref={barBottomRef}
            className="ap-morph-bar ap-morph-bar--bottom"
          />
        </span>
      </button>
    </div>
  );
}

export default MorphMenu;
