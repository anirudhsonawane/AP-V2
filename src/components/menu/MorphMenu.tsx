import { useEffect, useRef } from "react";

import "./MorphMenu.css";

export interface MorphMenuProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (target: "services" | "about") => void;
}

/**
 * Single morphing Dusk Blue menu box (exact auge-xp.com 10:47 PM open/close).
 * - Hover opens & closes cleanly on desktop mouse pointers (90ms leave intent delay).
 * - Click / tap toggles for touch & keyboard; Escape / outside click closes.
 * - All 3 nav links slide in together as one unified group.
 */
export function MorphMenu({
  isOpen,
  onOpenChange,
  onNavigate,
}: MorphMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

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
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleLinkClick = (target: "services" | "about") => {
    onOpenChange(false);
    onNavigate?.(target);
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
        <div className="ap-morph-group">
          <button
            type="button"
            className="ap-morph-link"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => handleLinkClick("services")}
          >
            Services
          </button>
          <button
            type="button"
            className="ap-morph-link"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => handleLinkClick("about")}
          >
            About
          </button>
          <a
            href="mailto:info@ayushpharmaeng.com"
            className="ap-morph-link"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => onOpenChange(false)}
          >
            Let’s talk
          </a>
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
