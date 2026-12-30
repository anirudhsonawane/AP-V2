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
 * Single morphing Dusk Blue menu box with sliding Azure Mist highlight pill
 * and glyph-scramble link hover (matches auge-xp.com 11:15 PM reference).
 */
export function MorphMenu({
  isOpen,
  onOpenChange,
  onNavigate,
}: MorphMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const closeTimerRef = useRef<number | null>(null);
  const cancelScrambleRef = useRef<() => void>(() => {});
  const pillMountedRef = useRef(false);

  // Clear highlight & restore labels whenever menu closes
  useEffect(() => {
    if (!isOpen) {
      setHoveredIdx(null);
      pillMountedRef.current = false;
      cancelScrambleRef.current();
      cancelScrambleRef.current = () => {};
      ITEMS.forEach((item, i) => {
        const el = itemRefs.current[i];
        if (el) el.textContent = item.label;
      });
    }
  }, [isOpen]);

  // Move & resize the gliding Azure Mist pill behind the hovered link
  useEffect(() => {
    const pill = pillRef.current;
    const group = groupRef.current;
    if (!pill || !group) return;

    if (hoveredIdx === null) {
      pill.classList.remove("is-visible");
      pillMountedRef.current = false;
      return;
    }

    const targetEl = itemRefs.current[hoveredIdx];
    if (!targetEl) return;

    const padX = 16;
    const padY = 4;
    const left = targetEl.offsetLeft - padX;
    const top = targetEl.offsetTop - padY;
    const width = targetEl.offsetWidth + padX * 2;
    const height = targetEl.offsetHeight + padY * 2;

    if (!pillMountedRef.current) {
      // Snap cleanly into position on first enter, then glide smoothly between items
      pill.style.transition = "opacity 0.16s ease, transform 0s, width 0s, height 0s";
      pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      pill.style.width = `${width}px`;
      pill.style.height = `${height}px`;
      // Force layout before re-enabling smooth glide transitions
      void pill.offsetWidth;
      pill.style.transition = "";
      pillMountedRef.current = true;
    } else {
      pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      pill.style.width = `${width}px`;
      pill.style.height = `${height}px`;
    }

    pill.classList.add("is-visible");
  }, [hoveredIdx]);

  // Scramble hovered link text (matches 00:03 "Reqoz" -> "About" & 00:05 "Mofks" -> "Works")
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
          ref={groupRef}
          className="ap-morph-group"
          onPointerLeave={() => setHoveredIdx(null)}
        >
          {/* Gliding Azure Mist highlight pill that morphs between hovered links */}
          <span ref={pillRef} className="ap-morph-pill" aria-hidden="true" />

          {ITEMS.map((item, idx) =>
            item.href ? (
              <a
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                href={item.href}
                className={`ap-morph-link ${hoveredIdx === idx ? "is-active" : ""}`}
                tabIndex={isOpen ? 0 : -1}
                onPointerEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onClick={() => handleLinkClick(item.id)}
              >
                {item.label}
              </a>
            ) : (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                className={`ap-morph-link ${hoveredIdx === idx ? "is-active" : ""}`}
                tabIndex={isOpen ? 0 : -1}
                onPointerEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onClick={() => handleLinkClick(item.id)}
              >
                {item.label}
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
