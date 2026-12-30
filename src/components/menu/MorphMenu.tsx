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
 * Single morphing Dusk Blue menu box with per-link left-to-right slide-in
 * Azure Mist fill wipe and glyph-scramble hover.
 */
export function MorphMenu({
  isOpen,
  onOpenChange,
  onNavigate,
}: MorphMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const closeTimerRef = useRef<number | null>(null);
  const cancelScrambleRef = useRef<() => void>(() => {});

  // Clear highlight & restore labels whenever menu closes
  useEffect(() => {
    if (!isOpen) {
      setHoveredIdx(null);
      cancelScrambleRef.current();
      cancelScrambleRef.current = () => {};
      ITEMS.forEach((item, i) => {
        const el = itemRefs.current[i];
        if (el) el.textContent = item.label;
      });
    }
  }, [isOpen]);

  // Scramble hovered link text in sync with the slide-in fill wipe
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    cancelScrambleRef.current();
    cancelScrambleRef.current = () => {};

    if (hoveredIdx === null) return;

    const item = ITEMS[hoveredIdx];
    const el = itemRefs.current[hoveredIdx];
    cancelScrambleRef.current = startScramble(
      el,
      item.label,
      380,
      reducedMotion,
    );

    return () => {
      cancelScrambleRef.current();
      cancelScrambleRef.current = () => {};
      if (el) el.textContent = item.label;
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
                onBlur={() => setHoveredIdx((curr) => (curr === idx ? null : curr))}
                onClick={() => handleLinkClick(item.id)}
              >
                <span
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  className="ap-morph-label"
                >
                  {item.label}
                </span>
              </a>
            ) : (
              <button
                key={item.id}
                type="button"
                className={`ap-morph-link ${hoveredIdx === idx ? "is-active" : ""}`}
                tabIndex={isOpen ? 0 : -1}
                onPointerEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx((curr) => (curr === idx ? null : curr))}
                onClick={() => handleLinkClick(item.id)}
              >
                <span
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  className="ap-morph-label"
                >
                  {item.label}
                </span>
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
