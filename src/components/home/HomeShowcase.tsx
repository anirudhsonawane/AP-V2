import { useCallback, useEffect, useRef, useState } from "react";

import { SHOWCASE_SERVICES } from "../../data/services";
import { startScramble } from "../../utils/scramble";
import { CustomCursor } from "../cursor/CustomCursor";
import { MorphMenu } from "../menu/MorphMenu";
import { PixelWordmark } from "./PixelWordmark";
import "./HomeShowcase.css";

interface HomeShowcaseProps {
  revealed: boolean;
  onReplayIntro: () => void;
  onOpenServices: (serviceIdx?: number) => void;
}

const EYEBROW_TEXT = "AYUSH PHARMA & ENGINEERING©";
const BADGE_TEXT = "View Services";

export function HomeShowcase({
  revealed,
  onReplayIntro,
  onOpenServices,
}: HomeShowcaseProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const catRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const menuOpenRef = useRef(false);
  const revealedRef = useRef(revealed);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const entranceSkewRef = useRef(0);
  const hoverPauseRef = useRef(false);
  const speedMultRef = useRef(1);
  const scrambleFnRef = useRef<(() => void) | null>(null);

  menuOpenRef.current = menuOpen;
  revealedRef.current = revealed;

  const handleHoverCardChange = useCallback((idx: number | null) => {
    hoverPauseRef.current = idx !== null;
    setHoveredCardIdx(idx);
  }, []);

  // Double the 7 services for seamless infinite horizontal looping
  const loopItems = [...SHOWCASE_SERVICES, ...SHOWCASE_SERVICES];

  // Infinite continuous auto-scrolling staircase carousel + position-based bottom auto-crop
  useEffect(() => {
    const viewport = carouselRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let halfWidth = 0;
    let dragging = false;
    let dragStartX = 0;
    let dragStartTarget = 0;
    let dragMovedPx = 0;
    let wmSkewCurrent = 0;
    let rafId = 0;
    let lastTime = performance.now();

    let fullMediaH = 0;
    const mediaNodes = Array.from(
      track.querySelectorAll<HTMLElement>(".ap-stair-media"),
    );
    const captionNodes = Array.from(
      track.querySelectorAll<HTMLElement>(".ap-stair-caption"),
    );
    const imgNodes = Array.from(
      track.querySelectorAll<HTMLImageElement>(".ap-stair-img"),
    );

    const applyCrop = (idx: number, cropBottomPct: number) => {
      const media = mediaNodes[idx];
      if (!media) return;
      const clipVal = `inset(0px 0px ${cropBottomPct.toFixed(2)}% 0px)`;
      media.style.clipPath = clipVal;
      (
        media.style as CSSStyleDeclaration & { webkitClipPath?: string }
      ).webkitClipPath = clipVal;
      const caption = captionNodes[idx];
      if (caption && fullMediaH > 0) {
        const visiblePx = fullMediaH * (1 - cropBottomPct / 100);
        caption.style.transform = `translate3d(0, ${visiblePx.toFixed(1)}px, 0)`;
      }
    };

    const measure = () => {
      halfWidth = track.scrollWidth / 2;
      const bandH = viewport.clientHeight;
      // Keep every card elongated at full band height (98%) so entering right card runs long & tall
      fullMediaH = Math.max(240, Math.round(bandH * 0.98));
      for (let i = 0; i < mediaNodes.length; i++) {
        mediaNodes[i].style.height = `${fullMediaH}px`;
        if (reducedMotion) {
          const factor = Number(mediaNodes[i].dataset.factor || "0.8");
          const staticCrop = Math.max(
            0,
            Math.min(52, (1 - factor / 0.98) * 100),
          );
          applyCrop(i, staticCrop);
        }
      }
    };

    measure();
    window.addEventListener("resize", measure);

    const onWheel = (event: WheelEvent) => {
      if (menuOpenRef.current) return;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (Math.abs(delta) < 1) return;
      event.preventDefault();
      scrollTargetRef.current += delta * 1.1;
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      dragStartX = event.clientX;
      dragStartTarget = scrollTargetRef.current;
      dragMovedPx = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - dragStartX;
      dragMovedPx = Math.max(dragMovedPx, Math.abs(dx));
      scrollTargetRef.current = dragStartTarget - dx * 1.35;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      const wasClick = dragMovedPx < 6;
      dragging = false;
      if (wasClick && !menuOpenRef.current) {
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        const mediaEl = hit?.closest<HTMLElement>(".ap-stair-media");
        if (mediaEl) {
          const rawIdx = Number(mediaEl.dataset.cardIdx ?? "0");
          const serviceIdx = Number.isFinite(rawIdx)
            ? rawIdx % SHOWCASE_SERVICES.length
            : 0;
          onOpenServices(serviceIdx);
        }
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (halfWidth === 0) measure();

      // Continuous steady right-to-left cruise; eases smoothly to a complete stop on card hover
      const targetMult = hoverPauseRef.current ? 0 : 1;
      const brakeRate = targetMult === 0 ? 10 : 5.5;
      speedMultRef.current +=
        (targetMult - speedMultRef.current) * (1 - Math.exp(-brakeRate * dt));
      if (targetMult === 0 && speedMultRef.current < 0.002) {
        speedMultRef.current = 0;
      }

      if (
        !reducedMotion &&
        revealedRef.current &&
        !dragging &&
        speedMultRef.current > 0
      ) {
        const baseSpeed = Math.min(165, Math.max(105, window.innerWidth * 0.12));
        const advance = baseSpeed * speedMultRef.current * dt;
        scrollTargetRef.current += advance;
        scrollCurrentRef.current += advance;
      }

      const diff = scrollTargetRef.current - scrollCurrentRef.current;
      const lerp = reducedMotion ? 1 : 1 - Math.exp(-5.4 * dt);
      scrollCurrentRef.current += diff * lerp;
      entranceSkewRef.current *= Math.pow(0.9, dt * 60);

      if (halfWidth > 0) {
        let wrapped = scrollCurrentRef.current % halfWidth;
        if (wrapped < 0) wrapped += halfWidth;

        // Straight 90° edges at rest; gentle momentum skew only on entrance / user wheel scroll
        const velSkew = reducedMotion
          ? 0
          : Math.max(-7, Math.min(7, diff * -0.024));
        const totalSkew = velSkew + entranceSkewRef.current * 0.45;

        track.style.transform = `translate3d(${-wrapped}px, 0, 0) skewX(${totalSkew.toFixed(2)}deg)`;

        if (wordmarkRef.current && !reducedMotion) {
          // Dedicated dramatic scroll-linked skew on AYUSH (grounded "pharma & engineering" below)
          const targetWmSkew =
            Math.max(-18, Math.min(18, diff * -0.058)) +
            entranceSkewRef.current * 1.1;
          wmSkewCurrent +=
            (targetWmSkew - wmSkewCurrent) * (1 - Math.exp(-7.2 * dt));
          const clampedWmSkew = Math.max(-18, Math.min(18, wmSkewCurrent));
          wordmarkRef.current.style.transform =
            Math.abs(clampedWmSkew) > 0.04
              ? `skewX(${clampedWmSkew.toFixed(2)}deg)`
              : "none";
        }

        // Smooth position-based bottom auto-crop + inner horizontal parallax
        if (!reducedMotion) {
          const vpW = Math.max(1, window.innerWidth);
          const vpCenter = vpW / 2;

          for (let i = 0; i < imgNodes.length; i++) {
            const img = imgNodes[i];
            const media = mediaNodes[i];
            const rect = media?.getBoundingClientRect();
            if (!rect) continue;

            const cardCenter = rect.left + rect.width / 2;
            const norm = (cardCenter - vpCenter) / vpW;
            const shiftPct = Math.max(-8, Math.min(8, norm * -11));
            img.style.transform = `translate3d(${shiftPct.toFixed(2)}%, 0, 0) scale(1.18)`;

            // Elongated dramatic staircase step: entering right card is longest (~98% bandH),
            // stepping clearly shorter -> shortest toward the left edge (down to ~46% bandH)
            const halfCard = rect.width / 2;
            const u = Math.max(
              0,
              Math.min(1, (cardCenter + halfCard) / (vpW + rect.width)),
            );
            const eased = 0.52 * u + 0.48 * u * u;
            const cropBottomPct = (1 - eased) * 52;
            applyCrop(i, cropBottomPct);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      window.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  // Kick forward right-to-left momentum skew when preloader peels off (and reset cleanly on replay)
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      entranceSkewRef.current = 0;
      return;
    }

    if (revealed) {
      scrollCurrentRef.current = 0;
      scrollTargetRef.current = 260;
      entranceSkewRef.current = -11;
    } else {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      entranceSkewRef.current = 0;
    }
  }, [revealed]);

  // Scramble hovered card title & category right below its live cropped bottom edge
  useEffect(() => {
    if (hoveredCardIdx === null) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const item = SHOWCASE_SERVICES[hoveredCardIdx % SHOWCASE_SERVICES.length];

    const cancels = [
      startScramble(
        titleRefs.current[hoveredCardIdx],
        item.title.toUpperCase(),
        460,
        reducedMotion,
        true,
      ),
      startScramble(
        catRefs.current[hoveredCardIdx],
        item.category.toUpperCase(),
        520,
        reducedMotion,
        true,
      ),
    ];

    return () => cancels.forEach((cancel) => cancel());
  }, [hoveredCardIdx]);

  // Balanced glyph scramble on the right intro eyebrow (on reveal + hover replay)
  useEffect(() => {
    const el = eyebrowRef.current;
    if (!el) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let cancel = () => {};

    const runScramble = () => {
      cancel();
      cancel = startScramble(el, EYEBROW_TEXT, 1050, reducedMotion, true);
    };

    scrambleFnRef.current = runScramble;

    if (!revealed) {
      el.textContent = "";
      return;
    }

    runScramble();
    return () => {
      cancel();
      scrambleFnRef.current = null;
    };
  }, [revealed]);

  return (
    <div className={`ap-home ${revealed ? "is-revealed" : ""}`}>
      {/* Fixed top-right AP mark with crisp CRT slice-glitch hover (click replays intro) */}
      <button
        type="button"
        className="ap-corner-mark"
        onClick={onReplayIntro}
        aria-label="Ayush Pharma & Engineering — replay intro"
        title="Replay intro"
      >
        <span className="ap-corner-base" aria-hidden="true" />
        <span className="ap-corner-ghost" aria-hidden="true" />
        <span className="ap-corner-slice ap-corner-slice--1" aria-hidden="true" />
        <span className="ap-corner-slice ap-corner-slice--2" aria-hidden="true" />
        <span className="ap-corner-slice ap-corner-slice--3" aria-hidden="true" />
        <span className="ap-corner-slice ap-corner-slice--4" aria-hidden="true" />
        <span className="ap-corner-slice ap-corner-slice--5" aria-hidden="true" />
      </button>

      {/* Top 63%: Elongated Infinite Staircase Horizontal Services Carousel */}
      <div
        ref={carouselRef}
        className="ap-carousel"
        role="region"
        aria-label="Ayush Pharma & Engineering core validation services"
      >
        <div ref={trackRef} className="ap-carousel-track">
          {loopItems.map((item, idx) => (
            <article
              key={`${item.id}-${idx}`}
              className={`ap-stair-card ${hoveredCardIdx === idx ? "is-hovered" : ""}`}
              aria-hidden={idx >= SHOWCASE_SERVICES.length}
            >
              <div
                className="ap-stair-media"
                data-factor={item.heightFactor}
                data-card-idx={idx}
              >
                <img
                  className="ap-stair-img"
                  src={item.image}
                  alt={idx < SHOWCASE_SERVICES.length ? item.alt : ""}
                  draggable={false}
                />
              </div>

              <div className="ap-stair-caption">
                <h2
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                  className="ap-stair-title"
                >
                  {item.title}
                </h2>
                <span
                  ref={(el) => {
                    catRefs.current[idx] = el;
                  }}
                  className="ap-stair-cat"
                >
                  {item.category}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Bottom 37%: Monumental AYUSH + Surgena subtitle & auge-matched intro copy */}
      <section className="ap-bottom" aria-label="Brand overview">
        <PixelWordmark wordmarkRef={wordmarkRef} />

        <div
          className="ap-intro"
          onMouseEnter={() => scrambleFnRef.current?.()}
        >
          <p ref={eyebrowRef} className="ap-intro-eyebrow" />
          <p style={{ margin: 0 }}>
            <span className="ap-intro-line-mask">
              <span
                className="ap-intro-line"
                style={{ transitionDelay: "0.08s" }}
              >
                An ISO 9001:2015 certified CQV &amp; validation
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span
                className="ap-intro-line"
                style={{ transitionDelay: "0.16s" }}
              >
                partner delivering airflow visualisation,
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span
                className="ap-intro-line"
                style={{ transitionDelay: "0.24s" }}
              >
                media fill, pure steam, HVAC, thermal
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span
                className="ap-intro-line"
                style={{ transitionDelay: "0.32s" }}
              >
                mapping &amp; CSV across India since 2012.
              </span>
            </span>
          </p>
        </div>
      </section>

      {/* Standalone Morphing Menu module (src/components/menu) */}
      <MorphMenu
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        onNavigate={(target) => {
          if (target === "services") onOpenServices(0);
        }}
      />

      {/* Standalone Trailing Cursor & Hover Badge module (src/components/cursor) */}
      <CustomCursor
        badgeText={BADGE_TEXT}
        suspended={menuOpen}
        onHoverCardChange={handleHoverCardChange}
      />

      {/* Fixed Minimal Bottom Bar */}
      <footer className="ap-bottom-bar">
        <div className="ap-bar-group">
          <span>© 2026</span>
          <span className="ap-hide-mobile">—</span>
          <span className="ap-hide-mobile">ISO 9001:2015</span>
          <span>|</span>
          <a href="tel:+919370111116">+91 93701 11116</a>
        </div>

        <div className="ap-bar-group">
          <a href="mailto:info@ayushpharmaeng.com">Email</a>
          <span>|</span>
          <span>Chhatrapati Sambhaji Nagar</span>
        </div>
      </footer>
    </div>
  );
}

export default HomeShowcase;
