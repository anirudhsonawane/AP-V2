import { useEffect, useRef } from "react";

interface PixelWordmarkProps {
  wordmarkRef: React.RefObject<HTMLHeadingElement | null>;
}

interface InkCell {
  rx: number;
  ry: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  sv: number;
  disturbed: boolean;
}

/**
 * Interactive pixel-block displacement wordmark inspired by ChainGPT Labs footer:
 * - At rest: razor-sharp solid Dusk Blue (#26538D) "A◆YUSH"
 * - On hover/move: letter strokes fracture & push outward into chunky stepped blocks
 * - On leave: blocks magnetically spring back into crisp solid typography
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
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!offCtx) return;

    let dpr = 1;
    let cssW = 0;
    let cssH = 0;
    let cellSize = 9;
    let snapStep = 5;
    let cells: InkCell[] = [];
    let settled = true;
    let rafId = 0;
    let lastTime = performance.now();

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false };

    const INK_COLOR = "#26538d";
    const FONT_STACK =
      '"Helvetica Neue", "Arial Narrow", Impact, "Inter", Arial, sans-serif';

    const buildWordmark = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = host.getBoundingClientRect();
      // Compute crisp responsive font size matching the original A◆YUSH display scale
      const fontSize = Math.max(
        52,
        Math.min(166, Math.round(window.innerWidth * 0.122)),
      );
      const padX = 28;
      const padY = 26;

      // Measure A + diamond + YUSH accurately
      offCtx.font = `900 ${fontSize}px ${FONT_STACK}`;
      const mA = offCtx.measureText("A").width;
      const diamondSize = Math.max(12, Math.min(22, Math.round(fontSize * 0.15)));
      const diamondGap = Math.round(fontSize * 0.11);
      const tightTrack = -fontSize * 0.045;

      const yushChars = ["Y", "U", "S", "H"];
      const yushWidths = yushChars.map((ch) => offCtx.measureText(ch).width);
      const totalYushW =
        yushWidths.reduce((a, b) => a + b, 0) + tightTrack * (yushChars.length - 1);

      const textW = Math.ceil(mA + diamondGap * 2 + diamondSize + totalYushW);
      const capH = Math.ceil(fontSize * 0.78);

      cssW = Math.max(Math.min(textW + padX * 2, Math.ceil(rect.width || window.innerWidth)), textW + padX * 2);
      cssH = capH + padY * 2;

      // Keep canvas width compact to fit its column cleanly without overflowing
      const maxColW = Math.max(240, Math.floor((host.parentElement?.clientWidth || window.innerWidth * 0.6) - 4));
      const drawScale = cssW > maxColW ? maxColW / cssW : 1;
      const finalFont = Math.max(40, Math.round(fontSize * drawScale));
      const finalPadX = Math.round(padX * drawScale);
      const finalPadY = Math.round(padY * drawScale);
      const finalDiamond = Math.max(10, Math.round(diamondSize * drawScale));
      const finalGap = Math.round(diamondGap * drawScale);
      const finalTrack = -finalFont * 0.045;

      offCtx.font = `900 ${finalFont}px ${FONT_STACK}`;
      const fA = offCtx.measureText("A").width;
      const fWidths = yushChars.map((ch) => offCtx.measureText(ch).width);
      const fYushW =
        fWidths.reduce((a, b) => a + b, 0) + finalTrack * (yushChars.length - 1);
      const fTotalW = Math.ceil(fA + finalGap * 2 + finalDiamond + fYushW);
      const fCapH = Math.ceil(finalFont * 0.76);

      cssW = fTotalW + finalPadX * 2;
      cssH = fCapH + finalPadY * 2;

      host.style.width = `${cssW}px`;
      host.style.height = `${cssH}px`;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      offscreen.width = cssW;
      offscreen.height = cssH;
      offCtx.clearRect(0, 0, cssW, cssH);
      offCtx.fillStyle = INK_COLOR;
      offCtx.font = `900 ${finalFont}px ${FONT_STACK}`;
      offCtx.textBaseline = "alphabetic";
      offCtx.textAlign = "left";

      const baselineY = finalPadY + fCapH;
      let cursorX = finalPadX;

      offCtx.fillText("A", cursorX, baselineY);
      cursorX += fA + finalGap;

      // Crisp rotated Dusk Blue diamond matching the brand mark
      const dCx = cursorX + finalDiamond / 2;
      const dCy = baselineY - finalDiamond * 0.62;
      offCtx.save();
      offCtx.translate(dCx, dCy);
      offCtx.rotate(Math.PI / 4);
      offCtx.fillRect(
        -finalDiamond / 2,
        -finalDiamond / 2,
        finalDiamond,
        finalDiamond,
      );
      offCtx.restore();
      cursorX += finalDiamond + finalGap;

      for (let i = 0; i < yushChars.length; i++) {
        offCtx.fillText(yushChars[i], cursorX, baselineY);
        cursorX += fWidths[i] + finalTrack;
      }

      // Sample solid ink cells on a chunky grid (exact ChainGPT Labs stepped block feel)
      cellSize = Math.max(6, Math.round(fCapH / 12.5));
      snapStep = Math.max(3, Math.round(cellSize * 0.55));
      const imgData = offCtx.getImageData(0, 0, cssW, cssH).data;
      const nextCells: InkCell[] = [];

      for (let y = 0; y < cssH; y += cellSize) {
        for (let x = 0; x < cssW; x += cellSize) {
          const sx = Math.min(cssW - 1, Math.floor(x + cellSize * 0.5));
          const sy = Math.min(cssH - 1, Math.floor(y + cellSize * 0.5));
          const alpha = imgData[(sy * cssW + sx) * 4 + 3];
          if (alpha > 110) {
            nextCells.push({
              rx: x,
              ry: y,
              x,
              y,
              vx: 0,
              vy: 0,
              scale: 1,
              sv: 0,
              disturbed: false,
            });
          }
        }
      }
      cells = nextCells;
      settled = true;

      // Immediate crisp static paint
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.drawImage(offscreen, 0, 0, cssW, cssH);
    };

    buildWordmark();

    const onResize = () => buildWordmark();
    window.addEventListener("resize", onResize);

    // Ensure crisp redraw once web/system font settles
    document.fonts?.ready?.then(() => {
      buildWordmark();
    });

    const onMove = (event: PointerEvent) => {
      if (reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const nx = event.clientX - rect.left;
      const ny = event.clientY - rect.top;
      if (pointer.inside) {
        pointer.vx = Math.max(-45, Math.min(45, nx - pointer.x));
        pointer.vy = Math.max(-45, Math.min(45, ny - pointer.y));
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.inside = true;
      settled = false;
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
      const dt = Math.min(0.04, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      if (!settled && !reducedMotion) {
        const radius = Math.max(58, cellSize * 8.2);
        const radiusSq = radius * radius;
        const stiffness = 175;
        const damping = 14.5;
        let anyMoving = false;

        pointer.vx *= 0.82;
        pointer.vy *= 0.82;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);

        for (let i = 0; i < cells.length; i++) {
          const c = cells[i];
          const cx = c.rx + cellSize * 0.5;
          const cy = c.ry + cellSize * 0.5;

          if (pointer.inside) {
            const dx = cx - pointer.x;
            const dy = cy - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < radiusSq && dSq > 0.01) {
              const dist = Math.sqrt(dSq);
              const t = 1 - dist / radius;
              const push = t * t * cellSize * 2.8;
              const nx = dx / dist;
              const ny = dy / dist;

              // Repel outward + subtle directional drag like physical blocks parting under the cursor
              c.vx += (nx * push * 18 + pointer.vx * t * 3.4) * dt * 10;
              c.vy += (ny * push * 18 + pointer.vy * t * 3.4) * dt * 10;
              // Chunky edge bulge just outside the carved center
              const targetScale = t > 0.62 ? 0.55 : 1 + t * 0.42;
              c.sv += (targetScale - c.scale) * 90 * dt;
              c.disturbed = true;
            }
          }

          // Magnetic spring back to exact rest position
          c.vx += ((c.rx - c.x) * stiffness - c.vx * damping) * dt;
          c.vy += ((c.ry - c.y) * stiffness - c.vy * damping) * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;

          c.sv += ((1 - c.scale) * 180 - c.sv * 15) * dt;
          c.scale += c.sv * dt;

          const errX = Math.abs(c.x - c.rx);
          const errY = Math.abs(c.y - c.ry);
          const errS = Math.abs(c.scale - 1);

          if (errX > 0.35 || errY > 0.35 || errS > 0.025 || Math.abs(c.vx) > 0.6 || Math.abs(c.vy) > 0.6) {
            anyMoving = true;
          } else {
            c.x = c.rx;
            c.y = c.ry;
            c.vx = 0;
            c.vy = 0;
            c.scale = 1;
            c.sv = 0;
            c.disturbed = false;
          }
        }

        if (!anyMoving && !pointer.inside) {
          // Completely settled -> draw razor-sharp original bitmap
          settled = true;
          ctx.drawImage(offscreen, 0, 0, cssW, cssH);
        } else {
          // Active disturbance -> draw crisp quantized stepped blocks (matches LABS silhouette!)
          ctx.fillStyle = INK_COLOR;
          for (let i = 0; i < cells.length; i++) {
            const c = cells[i];
            if (!c.disturbed) {
              ctx.fillRect(c.rx - 0.35, c.ry - 0.35, cellSize + 0.7, cellSize + 0.7);
            } else {
              const ox = Math.round((c.x - c.rx) / snapStep) * snapStep;
              const oy = Math.round((c.y - c.ry) / snapStep) * snapStep;
              const s = Math.max(0.28, Math.min(1.5, c.scale));
              const w = Math.max(2, Math.round(cellSize * s) + 1);
              const px = c.rx + ox + (cellSize - w) * 0.5;
              const py = c.ry + oy + (cellSize - w) * 0.5;
              ctx.fillRect(Math.round(px), Math.round(py), w, w);
            }
          }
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
      ref={wordmarkRef}
      className="ap-wordmark ap-wordmark--pixel"
      aria-label="Ayush Pharma and Engineering"
    >
      <span className="ap-sr-only">Ayush Pharma &amp; Engineering</span>
      <div ref={hostRef} className="ap-pixel-wm-host" aria-hidden="true">
        <canvas ref={canvasRef} className="ap-pixel-wm-canvas" />
      </div>
    </h1>
  );
}

export default PixelWordmark;
