import { useEffect, useRef } from "react";

interface PixelWordmarkProps {
  wordmarkRef: React.RefObject<HTMLDivElement | null>;
}

interface TrailCell {
  vx: number;
  vy: number;
  energy: number;
}

/**
 * ChainGPT Labs-style liquid pixel-block UV displacement wordmark:
 * - Untouched letters & resting state: 100% razor-sharp DPR vector "AYUSH"
 * - Inside cursor trail: chunky square blocks of the crisp bitmap slice, shift,
 *   step, and carve clean cutouts strictly along the cursor path
 * - Paired directly underneath with "pharma & engineering" in brand font Surgena
 */
export function PixelWordmark({ wordmarkRef }: PixelWordmarkProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;

    let dpr = 1;
    let cssW = 0;
    let cssH = 0;
    let blockSize = 12;
    let cols = 0;
    let rows = 0;
    let grid: TrailCell[] = [];
    let isDirty = false;
    let rafId = 0;
    let lastTime = performance.now();

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      inside: false,
    };

    const INK_COLOR = "#26538d";
    const FONT_STACK =
      '"Helvetica Neue", "Arial Narrow", Impact, "Inter", Arial, sans-serif';

    const buildWordmark = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const fontSize = Math.max(
        52,
        Math.min(168, Math.round(window.innerWidth * 0.125)),
      );
      const padX = 28;
      const padY = 22;
      const chars = ["A", "Y", "U", "S", "H"];
      const trackRatio = -0.028;

      offCtx.font = `700 ${fontSize}px ${FONT_STACK}`;
      const rawWidths = chars.map((ch) => offCtx.measureText(ch).width);
      const rawTextW =
        rawWidths.reduce((a, b) => a + b, 0) +
        fontSize * trackRatio * (chars.length - 1);
      const rawW = Math.ceil(rawTextW) + padX * 2;

      const maxColW = Math.max(
        240,
        Math.floor(
          (host.closest(".ap-wordmark")?.clientWidth ||
            window.innerWidth * 0.62) - 4,
        ),
      );
      const drawScale = rawW > maxColW ? maxColW / rawW : 1;

      const finalFont = Math.max(40, Math.round(fontSize * drawScale));
      const finalPadX = Math.round(padX * drawScale);
      const finalPadY = Math.round(padY * drawScale);
      const finalTrack = finalFont * trackRatio;

      offCtx.font = `700 ${finalFont}px ${FONT_STACK}`;
      const fWidths = chars.map((ch) => offCtx.measureText(ch).width);
      const fTotalW = Math.ceil(
        fWidths.reduce((a, b) => a + b, 0) + finalTrack * (chars.length - 1),
      );
      const fCapH = Math.ceil(finalFont * 0.74);

      cssW = fTotalW + finalPadX * 2;
      cssH = fCapH + finalPadY * 2;

      host.style.width = `${cssW}px`;
      host.style.height = `${cssH}px`;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      // Render razor-sharp high-DPR master bitmap (plain solid AYUSH, no diamond)
      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.clearRect(0, 0, cssW, cssH);
      offCtx.fillStyle = INK_COLOR;
      offCtx.font = `700 ${finalFont}px ${FONT_STACK}`;
      offCtx.textBaseline = "alphabetic";
      offCtx.textAlign = "left";

      const baselineY = finalPadY + fCapH;
      let cursorX = finalPadX;
      for (let i = 0; i < chars.length; i++) {
        offCtx.fillText(chars[i], cursorX, baselineY);
        cursorX += fWidths[i] + finalTrack;
      }

      // Sync subtitle flush-left margin with the exact left edge of "A"
      host.parentElement?.style.setProperty("--ap-wm-pad-x", `${finalPadX}px`);

      // Chunky square UV displacement grid matching ChainGPT Labs' 0:01–0:03 stepped ledges
      blockSize = Math.max(8, Math.min(14, Math.round(fCapH / 10.5)));
      cols = Math.ceil(cssW / blockSize);
      rows = Math.ceil(cssH / blockSize);
      grid = Array.from({ length: cols * rows }, () => ({
        vx: 0,
        vy: 0,
        energy: 0,
      }));
      isDirty = false;

      // Razor-sharp resting paint
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height, 0, 0, cssW, cssH);
    };

    buildWordmark();

    const onResize = () => buildWordmark();
    window.addEventListener("resize", onResize);
    document.fonts?.ready?.then(() => buildWordmark());

    const depositTrail = (x: number, y: number, vx: number, vy: number) => {
      const radius = Math.max(46, blockSize * 4.4);
      const minGx = Math.max(0, Math.floor((x - radius) / blockSize));
      const maxGx = Math.min(cols - 1, Math.floor((x + radius) / blockSize));
      const minGy = Math.max(0, Math.floor((y - radius) / blockSize));
      const maxGy = Math.min(rows - 1, Math.floor((y + radius) / blockSize));

      const speed = Math.hypot(vx, vy);
      const impulseBoost = Math.max(0.55, Math.min(2.2, speed / 9));

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const cx = gx * blockSize + blockSize * 0.5;
          const cy = gy * blockSize + blockSize * 0.5;
          const dx = cx - x;
          const dy = cy - y;
          const dist = Math.hypot(dx, dy);
          if (dist >= radius) continue;

          const falloff = 1 - dist / radius;
          const w = falloff * falloff;
          const cell = grid[gy * cols + gx];

          // Push outward from cursor + drag along pointer velocity (carves notches + stepped ledges!)
          const nx = dist > 0.01 ? dx / dist : 0;
          const ny = dist > 0.01 ? dy / dist : 0;
          const targetVx = nx * 16 * w * impulseBoost + vx * 0.9 * w;
          const targetVy = ny * 12 * w * impulseBoost + vy * 0.65 * w;

          cell.vx = Math.max(-28, Math.min(28, cell.vx * 0.45 + targetVx));
          cell.vy = Math.max(-22, Math.min(22, cell.vy * 0.45 + targetVy));
          cell.energy = Math.min(1, Math.max(cell.energy, w * 1.15));
          isDirty = true;
        }
      }
    };

    const onMove = (event: PointerEvent) => {
      if (reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const nx = event.clientX - rect.left;
      const ny = event.clientY - rect.top;

      if (pointer.inside) {
        const dx = Math.max(-36, Math.min(36, nx - pointer.x));
        const dy = Math.max(-36, Math.min(36, ny - pointer.y));
        pointer.vx = dx;
        pointer.vy = dy;

        // Interpolate fast sweeps so the cursor never skips a letter stroke
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (blockSize * 0.7)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          depositTrail(
            pointer.x + dx * t,
            pointer.y + dy * t,
            dx,
            dy,
          );
        }
      } else {
        depositTrail(nx, ny, 0, 0);
      }

      pointer.x = nx;
      pointer.y = ny;
      pointer.inside = true;
    };

    const onLeave = () => {
      pointer.inside = false;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      if (isDirty && !reducedMotion) {
        const decay = Math.pow(0.86, dt * 60);
        let anyActive = false;

        // Always start from the razor-sharp master bitmap so untouched letters stay 100% crisp!
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height, 0, 0, cssW, cssH);

        // Pass 1: decay & carve out ONLY active square blocks along the cursor trail
        const active: { gx: number; gy: number; vx: number; vy: number; energy: number }[] = [];
        for (let gy = 0; gy < rows; gy++) {
          for (let gx = 0; gx < cols; gx++) {
            const cell = grid[gy * cols + gx];
            if (cell.energy <= 0.025) {
              cell.vx = 0;
              cell.vy = 0;
              cell.energy = 0;
              continue;
            }
            anyActive = true;
            active.push({
              gx,
              gy,
              vx: cell.vx,
              vy: cell.vy,
              energy: cell.energy,
            });
            ctx.clearRect(gx * blockSize, gy * blockSize, blockSize, blockSize);

            // Smooth spring-like trail recovery
            cell.vx *= decay;
            cell.vy *= decay;
            cell.energy *= decay;
          }
        }

        // Pass 2: blit the shifted crisp high-DPR chunk from offscreen into each active square
        for (let i = 0; i < active.length; i++) {
          const { gx, gy, vx, vy, energy } = active[i];
          const destX = gx * blockSize;
          const destY = gy * blockSize;

          // Stepped quantized source UV offset (creates authentic ChainGPT Labs ledges!)
          const step = Math.max(2, Math.round(blockSize * 0.25));
          const shiftX = Math.round((vx * energy) / step) * step;
          const shiftY = Math.round((vy * energy) / step) * step;

          const srcCssX = destX - shiftX;
          const srcCssY = destY - shiftY;

          // Clamp strictly inside offscreen bounds (prevents Safari WebKit skipping out-of-bounds drawImage)
          const clampedSrcX = Math.max(0, srcCssX);
          const clampedSrcY = Math.max(0, srcCssY);
          const clampedSrcEndX = Math.min(cssW, srcCssX + blockSize);
          const clampedSrcEndY = Math.min(cssH, srcCssY + blockSize);
          const copyW = clampedSrcEndX - clampedSrcX;
          const copyH = clampedSrcEndY - clampedSrcY;

          if (copyW <= 0 || copyH <= 0) {
            continue;
          }

          ctx.drawImage(
            offscreen,
            clampedSrcX * dpr,
            clampedSrcY * dpr,
            copyW * dpr,
            copyH * dpr,
            destX + (clampedSrcX - srcCssX),
            destY + (clampedSrcY - srcCssY),
            copyW,
            copyH,
          );
        }

        if (!anyActive && !pointer.inside) {
          isDirty = false;
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <h1
      className="ap-wordmark ap-wordmark--pixel"
      aria-label="Ayush Pharma and Engineering"
    >
      <span className="ap-sr-only">Ayush Pharma &amp; Engineering</span>
      <div className="ap-wordmark-stack" aria-hidden="true">
        <div
          ref={(el) => {
            hostRef.current = el;
            wordmarkRef.current = el;
          }}
          className="ap-pixel-wm-host"
        >
          <canvas ref={canvasRef} className="ap-pixel-wm-canvas" />
        </div>
        <span className="ap-wordmark-sub">pharma &amp; engineering</span>
      </div>
    </h1>
  );
}

export default PixelWordmark;
