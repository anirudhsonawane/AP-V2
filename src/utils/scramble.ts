const UPPER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_GLYPHS = "abcdefghijklmnopqrstuvwxyz";

function randomGlyph(ch: string, forceUpper = false): string {
  if (ch === " " || ch === "©" || ch === "&" || ch === "·" || ch === "-") {
    return ch;
  }
  const isUpper =
    forceUpper || (ch === ch.toUpperCase() && ch !== ch.toLowerCase());
  const pool = isUpper ? UPPER_GLYPHS : LOWER_GLYPHS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Balanced glyph-by-glyph decode scramble with randomized per-character settle
 * thresholds so every word decodes organically across the full duration.
 */
export function startScramble(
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
