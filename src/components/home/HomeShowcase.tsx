import { useEffect, useRef, useState } from "react";

import { SHOWCASE_SERVICES } from "../../data/services";
import "./HomeShowcase.css";

interface HomeShowcaseProps {
  revealed: boolean;
  onReplayIntro: () => void;
}

const EYEBROW_TEXT = "AYUSH PHARMA & ENGINEERING©";
const BADGE_TEXT = "View service";
const UPPER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_GLYPHS = "abcdefghijklmnopqrstuvwxyz";

function randomGlyph(ch: string, forceUpper = false) {
  if (ch === " " || ch === "©" || ch === "&" || ch === "·" || ch === "-") {
    return ch;
  }
  const isUpper = forceUpper || (ch === ch.toUpperCase() && ch !== ch.toLowerCase());
  const pool = isUpper ? UPPER_GLYPHS : LOWER_GLYPHS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function startScramble(
  el: HTMLElement | null,
  target: string,
  durationMs: number,
  reducedMotion: boolean,
  forceUpper = false,
): () => void {
  if (!el) return () => {};
  if (reducedMotion) {
    el.textContent = target;
    return () => {};
  }

  const thresholds = Array.from(target, (ch) =>
    ch === " " || ch === "©" || ch === "&" || ch === "·" || ch === "-"
      ? 0
      : 0.16 + Math.random() * 0.8,
  );
  const current = Array.from(target, (ch) => randomGlyph(ch, forceUpper));
  const start = performance.now();
  let lastSwap = 0;
  let raf = 0;

  el.textContent = current.join("");

  const step = (now: number) => {
    const p = Math.min(1, (now - start) / durationMs);
    const shouldSwap = now - lastSwap >= 38;
    if (shouldSwap) lastSwap = now;

    for (let i = 0; i < target.length; i++) {
      const ch = target[i];
      if (
        ch === " " ||
        ch === "©" ||
        ch === "&" ||
        ch === "·" ||
        ch === "-" ||
        p >= thresholds[i]
      ) {
        current[i] = ch;
      } else if (shouldSwap) {
        current[i] = randomGlyph(ch, forceUpper);
      }
    }
    el.textContent = current.join("");
    if (p < 1) {
      raf = requestAnimationFrame(step);
    } else {
      el.textContent = target;
    }
  };

  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

export function HomeShowcase({ revealed, onReplayIntro }: HomeShowcaseProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pushedIdx, setPushedIdx] = useState<number | null>(null);
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);
  const [cursorVisible, setCursorVisible] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLHeadingElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const cursorLayerRef = useRef<HTMLDivElement>(null);
  const badgeTextRef = useRef<HTMLSpanElement>(null);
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
  const pointerTargetRef = useRef({ x: -100, y: -100, visible: false });
  const pointerPosRef = useRef({ x: -100, y: -100 });
  // Independent per-card elastic spring array (matches auge-xp.com 9:58 PM cloth-wave tilt!)
  const cardSpringsRef = useRef<
    { sx: number; sxv: number; sy: number; syv: number }[]
  >([]);
  const lastMoveDxRef = useRef(1);

  menuOpenRef.current = menuOpen;
  revealedRef.current = revealed;

  // Double the 7 services for seamless infinite horizontal looping
  const loopItems = [...SHOWCASE_SERVICES, ...SHOWCASE_SERVICES];

  // Infinite continuous auto-scrolling staircase carousel + wheel/drag momentum skew & inner parallax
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
    let rafId = 0;
    let lastTime = performance.now();

    let fullMediaH = 0;
    const cardNodes = Array.from(
      track.querySelectorAll<HTMLElement>(".ap-stair-card"),
    );
    const mediaNodes = Array.from(
      track.querySelectorAll<HTMLElement>(".ap-stair-media"),
    );
    const captionNodes = Array.from(
      track.querySelectorAll<HTMLElement>(".ap-stair-caption"),
    );
    const imgNodes = Array.from(
      track.querySelectorAll<HTMLImageElement>(".ap-stair-img"),
    );

    // Initialize one independent spring per card (synced cleanly on mount)
    cardSpringsRef.current = cardNodes.map(() => ({
      sx: 0,
      sxv: 0,
      sy: 0,
      syv: 0,
    }));

    const applyCrop = (
      idx: number,
      cropBottomPct: number,
    ) => {
      const media = mediaNodes[idx];
      if (!media) return;
      const clipVal = `inset(0px 0px ${cropBottomPct.toFixed(2)}% 0px)`;
      media.style.clipPath = clipVal;
      (media.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath =
        clipVal;
      const caption = captionNodes[idx];
      if (caption && fullMediaH > 0) {
        const visiblePx = fullMediaH * (1 - cropBottomPct / 100);
        caption.style.transform = `translate3d(0, ${visiblePx.toFixed(1)}px, 0)`;
      }
    };

    const measure = () => {
      halfWidth = track.scrollWidth / 2;
      const bandH = viewport.clientHeight;
      // Keep every card image at one fixed full height (+32px top overscan so skewY never exposes top gaps)
      fullMediaH = Math.max(252, Math.round(bandH * 0.96) + 32);
      for (let i = 0; i < mediaNodes.length; i++) {
        mediaNodes[i].style.height = `${fullMediaH}px`;
        if (reducedMotion) {
          const factor = Number(mediaNodes[i].dataset.factor || "0.8");
          const staticCrop = Math.max(0, Math.min(44, (1 - factor / 0.96) * 100));
          applyCrop(i, staticCrop);
        }
      }
    };

    measure();
    window.addEventListener("resize", measure);

    const onWheel = (event: WheelEvent) => {
      // Allow vertical wheel anywhere on the non-scrolling homepage to glide horizontally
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
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      scrollTargetRef.current = dragStartTarget - (event.clientX - dragStartX) * 1.35;
    };

    const onPointerUp = () => {
      dragging = false;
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

      if (!reducedMotion && revealedRef.current && !dragging && speedMultRef.current > 0) {
        const baseSpeed = Math.min(250, Math.max(160, window.innerWidth * 0.185));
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

        // Gentle wheel-only momentum skew on the track; individual card cloth-wave runs below
        const velSkew = reducedMotion
          ? 0
          : Math.max(-7, Math.min(7, diff * -0.024));
        const totalSkew = velSkew + entranceSkewRef.current * 0.45;

        track.style.transform = `translate3d(${-wrapped}px, 0, 0) skewX(${totalSkew.toFixed(2)}deg)`;

        // Keep wordmark grounded with subtle wheel/entrance momentum only (matches 9:58 PM video)
        if (wordmarkRef.current && !reducedMotion) {
          const wmSkew = Math.max(
            -14,
            Math.min(14, velSkew * 1.35 + entranceSkewRef.current * 1.0),
          );
          wordmarkRef.current.style.transform = `skewX(${wmSkew.toFixed(2)}deg)`;
        }

        // Per-card independent elastic cloth-wave (creates out-of-phase \ / \ tilt + diagonal edges!)
        if (!reducedMotion) {
          const vpW = Math.max(1, window.innerWidth);
          const vpCenter = vpW / 2;
          const springs = cardSpringsRef.current;

          for (let i = 0; i < imgNodes.length; i++) {
            const img = imgNodes[i];
            const media = mediaNodes[i];
            const card = cardNodes[i];
            const rect = media?.getBoundingClientRect();
            if (!rect || !card) continue;

            const cardCenter = rect.left + rect.width / 2;
            const norm = (cardCenter - vpCenter) / vpW;
            const shiftPct = Math.max(-8, Math.min(8, norm * -11));
            img.style.transform = `translate3d(${shiftPct.toFixed(2)}%, 0, 0) scale(1.18)`;

            // Smooth continuous diagonal staircase cut from the very first pixel entering
            // on the right (rect.left = vpW) to the very last pixel exiting on the left (rect.right = 0)
            const halfCard = rect.width / 2;
            const u = Math.max(
              0,
              Math.min(1, (cardCenter + halfCard) / (vpW + rect.width)),
            );
            const eased = 0.65 * u + 0.35 * u * u;
            const cropBottomPct = (1 - eased) * 46;
            applyCrop(i, cropBottomPct);

            // Slightly varied natural frequency per card so neighbors rebound \ / \ out of phase
            const sp = springs[i];
            if (sp) {
              const k = 120 + (i % 4) * 24;
              const damp = 7.4 + (i % 3) * 0.9;

              sp.sxv += (-sp.sx * k - sp.sxv * damp) * dt;
              sp.sx += sp.sxv * dt;
              if (sp.sx > 9) {
                sp.sx = 9;
                sp.sxv *= -0.35;
              } else if (sp.sx < -9) {
                sp.sx = -9;
                sp.sxv *= -0.35;
              }

              sp.syv += (-sp.sy * (k * 0.9) - sp.syv * damp) * dt;
              sp.sy += sp.syv * dt;
              if (sp.sy > 4.2) {
                sp.sy = 4.2;
                sp.syv *= -0.35;
              } else if (sp.sy < -4.2) {
                sp.sy = -4.2;
                sp.syv *= -0.35;
              }

              const active =
                Math.abs(sp.sx) > 0.02 || Math.abs(sp.sy) > 0.02;
              card.style.transform = active
                ? `skewX(${sp.sx.toFixed(2)}deg) skewY(${sp.sy.toFixed(2)}deg)`
                : "none";
            }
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

  // Smooth trailing diamond cursor dot + live hit-testing against moving cards (works even if cursor is still)
  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!finePointer) return;

    const layer = cursorLayerRef.current;
    if (!layer) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let lastCardIdx: number | null = null;
    let prevX: number | null = null;
    let prevY: number | null = null;

    const impulseCards = (
      cursorX: number,
      dx: number,
      dy: number,
    ) => {
      const track = trackRef.current;
      const springs = cardSpringsRef.current;
      if (!track || springs.length === 0) return;

      const cards = track.querySelectorAll<HTMLElement>(".ap-stair-card");
      const vpW = Math.max(1, window.innerWidth);
      const speed = Math.min(90, Math.hypot(dx, dy));
      if (speed < 1.5) return;

      for (let i = 0; i < cards.length; i++) {
        const sp = springs[i];
        if (!sp) continue;
        const rect = cards[i].getBoundingClientRect();
        if (rect.right < -200 || rect.left > vpW + 200) continue;

        const cardCenter = rect.left + rect.width / 2;
        const dist = (cardCenter - cursorX) / vpW;
        // Proximity ripple + alternating sign phase so neighboring cards fan \ / \ like cloth!
        const proximity = Math.exp(-dist * dist * 2.8);
        const phase = i % 2 === 0 ? 1 : -0.78;
        const skewImpulseX = (dx * -1.45) * (0.45 + proximity * 0.95);
        const skewImpulseY =
          (dx * 0.62 * phase + dy * 0.45) * (0.4 + proximity * 0.95);

        sp.sxv = Math.max(-130, Math.min(130, sp.sxv + skewImpulseX));
        sp.syv = Math.max(-72, Math.min(72, sp.syv + skewImpulseY));
      }
    };

    const onMove = (event: MouseEvent | PointerEvent) => {
      if (!pointerTargetRef.current.visible) {
        pointerPosRef.current.x = event.clientX;
        pointerPosRef.current.y = event.clientY;
        pointerTargetRef.current.visible = true;
        prevX = event.clientX;
        prevY = event.clientY;
        setCursorVisible(true);
      } else if (!reducedMotion && prevX !== null && prevY !== null) {
        const dx = event.clientX - prevX;
        const dy = event.clientY - prevY;
        prevX = event.clientX;
        prevY = event.clientY;
        if (Math.abs(dx) > 0.5) lastMoveDxRef.current = dx;
        impulseCards(event.clientX, dx, dy);
      }
      pointerTargetRef.current.x = event.clientX;
      pointerTargetRef.current.y = event.clientY;
    };

    const onLeaveDoc = () => {
      pointerTargetRef.current.visible = false;
      prevX = null;
      prevY = null;
      setCursorVisible(false);
      hoverPauseRef.current = false;
      layer.dataset.onDark = "false";
      if (lastCardIdx !== null) {
        lastCardIdx = null;
        setHoveredCardIdx(null);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeaveDoc);

    const tickCursor = () => {
      const target = pointerTargetRef.current;
      const pos = pointerPosRef.current;
      const ease = reducedMotion ? 1 : 0.22;
      pos.x += (target.x - pos.x) * ease;
      pos.y += (target.y - pos.y) * ease;
      layer.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;

      // Live hit-test visible image (for tag + pause) & dark ink (for crisp Azure Mist dot)
      if (target.visible) {
        const hit = document.elementFromPoint(target.x, target.y);
        const onDarkSurface = Boolean(
          hit?.closest(".ap-wm-letter, .ap-fab-card, .ap-fab-btn"),
        );
        layer.dataset.onDark = onDarkSurface ? "true" : "false";

        if (!menuOpenRef.current) {
          const mediaEl = hit?.closest<HTMLElement>(".ap-stair-media");
          const nextIdx = mediaEl
            ? Number(mediaEl.dataset.cardIdx ?? "-1")
            : -1;
          const resolved = Number.isFinite(nextIdx) && nextIdx >= 0 ? nextIdx : null;
          if (resolved !== lastCardIdx) {
            if (resolved !== null && !reducedMotion) {
              const dir = lastMoveDxRef.current >= 0 ? 1 : -1;
              const sp = cardSpringsRef.current[resolved];
              if (sp) {
                sp.sxv = Math.max(-130, Math.min(130, sp.sxv + dir * -42));
                sp.syv = Math.max(-72, Math.min(72, sp.syv + dir * 24));
              }
            }
            lastCardIdx = resolved;
            hoverPauseRef.current = resolved !== null;
            setHoveredCardIdx(resolved);
          }
        } else if (lastCardIdx !== null) {
          lastCardIdx = null;
          hoverPauseRef.current = false;
          setHoveredCardIdx(null);
        }
      } else if (lastCardIdx !== null) {
        lastCardIdx = null;
        hoverPauseRef.current = false;
        setHoveredCardIdx(null);
      }

      rafId = requestAnimationFrame(tickCursor);
    };

    rafId = requestAnimationFrame(tickCursor);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("pointerleave", onLeaveDoc);
    };
  }, []);

  // Scramble floating "View service" badge + hovered card title/category on enter
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (hoveredCardIdx === null) {
      if (badgeTextRef.current) badgeTextRef.current.textContent = BADGE_TEXT;
      return;
    }

    const item = SHOWCASE_SERVICES[hoveredCardIdx % SHOWCASE_SERVICES.length];
    const cancels = [
      startScramble(badgeTextRef.current, BADGE_TEXT, 480, reducedMotion),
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

  // Outside click / Escape to close floating bottom-right menu card
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const wordmarkLetters = ["Y", "U", "S", "H"];

  return (
    <div className={`ap-home ${revealed ? "is-revealed" : ""}`}>
      {/* Fixed top-right AP mark */}
      <button
        type="button"
        className="ap-corner-mark"
        onClick={onReplayIntro}
        aria-label="Ayush Pharma & Engineering — replay intro"
        title="Replay intro"
      />

      {/* Top 62%: Infinite Staircase Horizontal Services Carousel */}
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

      {/* Bottom 38%: Giant interactive A◆YUSH wordmark + scramble intro */}
      <section className="ap-bottom" aria-label="Brand overview">
        <h1
          ref={wordmarkRef}
          className="ap-wordmark"
          aria-label="Ayush Pharma and Engineering"
        >
          <span
            className={`ap-wm-letter ${pushedIdx === -1 ? "is-pushed" : ""}`}
            onMouseEnter={() => setPushedIdx(-1)}
            onMouseLeave={() => setPushedIdx(null)}
          >
            A
          </span>
          <span className="ap-wm-diamond" aria-hidden="true" />
          {wordmarkLetters.map((letter, idx) => (
            <span
              key={letter}
              className={`ap-wm-letter ${pushedIdx === idx ? "is-pushed" : ""}`}
              onMouseEnter={() => setPushedIdx(idx)}
              onMouseLeave={() => setPushedIdx(null)}
            >
              {letter}
            </span>
          ))}
        </h1>

        <div
          className="ap-intro"
          onMouseEnter={() => scrambleFnRef.current?.()}
        >
          <p ref={eyebrowRef} className="ap-intro-eyebrow" />
          <p style={{ margin: 0 }}>
            <span className="ap-intro-line-mask">
              <span className="ap-intro-line" style={{ transitionDelay: "0.08s" }}>
                An ISO 9001:2015 certified CQV &amp; validation
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span className="ap-intro-line" style={{ transitionDelay: "0.16s" }}>
                partner delivering airflow visualisation,
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span className="ap-intro-line" style={{ transitionDelay: "0.24s" }}>
                media fill, pure steam, HVAC, thermal
              </span>
            </span>
            <span className="ap-intro-line-mask">
              <span className="ap-intro-line" style={{ transitionDelay: "0.32s" }}>
                mapping &amp; CSV across India since 2012.
              </span>
            </span>
          </p>
        </div>
      </section>

      {/* Bottom-Right Floating Dusk Blue Menu */}
      <div
        ref={menuRef}
        className={`ap-fab-wrap ${menuOpen ? "is-open" : ""}`}
      >
        <nav className="ap-fab-card" aria-label="Primary navigation">
          <button
            type="button"
            className="ap-fab-link"
            onClick={() => setMenuOpen(false)}
          >
            Services
          </button>
          <button
            type="button"
            className="ap-fab-link"
            onClick={() => setMenuOpen(false)}
          >
            About
          </button>
          <button
            type="button"
            className="ap-fab-link"
            onClick={() => setMenuOpen(false)}
          >
            Experts
          </button>
          <a
            href="mailto:info@ayushpharmaeng.com"
            className="ap-fab-link"
            onClick={() => setMenuOpen(false)}
          >
            Let’s talk
          </a>
          <button
            type="button"
            className="ap-fab-link ap-fab-sub"
            onClick={() => {
              setMenuOpen(false);
              onReplayIntro();
            }}
          >
            ↻ Replay Intro
          </button>
          <span className="ap-fab-diamond" aria-hidden="true" />
        </nav>

        <button
          type="button"
          className="ap-fab-btn"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="ap-fab-lines" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>

      {/* Cursor-following trailing diamond + expanding "View service" badge */}
      <div
        ref={cursorLayerRef}
        className={`ap-cursor-layer ${cursorVisible ? "is-visible" : ""} ${hoveredCardIdx !== null ? "is-card-active" : ""}`}
        aria-hidden="true"
      >
        <span className="ap-cursor-dot" />
        <span className="ap-cursor-badge">
          <span ref={badgeTextRef}>{BADGE_TEXT}</span>
        </span>
      </div>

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
