import { useEffect, useRef, useState } from "react";

import { startScramble } from "../../utils/scramble";
import "./MorphMenu.css";

export interface MorphMenuProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (target: "services" | "about") => void;
}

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
 * Single morphing Dusk Blue menu box with exact dual-layer clip-path color-split
 * slide-in wipe + synced glyph scramble (matches auge-xp.com 11:29 PM reference).
 */
export function MorphMenu({
  isOpen,
  onOpenChange,
  onNavigate,
}: MorphMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const baseRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const closeTimerRef = useRef<number | null>(null);
  const cancelScrambleRef = useRef<() => void>(() => {});

  const resetLabel = (idx: number) => {
    const label = ITEMS[idx]?.label ?? "";
    const base = baseRefs.current[idx];
    const overlay = overlayRefs.current[idx];
    if (base) base.textContent = label;
    if (overlay) overlay.textContent = label;
  };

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
      <nav
        className="ap-morph-nav"
        aria-label="Primary navigation"
        aria-hidden={!isOpen}
      >
        <div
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

      <button
        type="button"
        className="ap-morph-trigger"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        onClick={() => onOpenChange(!isOpen)}
      >
        <span className="ap-morph-bars" aria-hidden="true">
          <span className="ap-morph-bar ap-morph-bar--top" />
          <span className="ap-morph-bar ap-morph-bar--bottom" />
        </span>
      </button>
    </div>
  );
}

export default MorphMenu;
