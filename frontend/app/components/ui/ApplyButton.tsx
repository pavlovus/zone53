import React, { useEffect, useRef } from "react";

/* --------------------------------------------------------------------------
   ApplyButton: a thin yellow frame with corner ticks. On hover an even grid
   of yellow dots sweeps across the frame from the side the pointer came in,
   each dot growing into place, and the grid then settles into a solid fill.
   On leave the fill lifts and the dots shrink away, sweeping toward the side
   the pointer left by.
   -------------------------------------------------------------------------- */

const STEP = 5; // grid spacing, px
const DOT = 2.2; // full dot size, px
const SWEEP = 0.26; // seconds for the sweep to cross the button
const GROW = 0.12; // seconds for one dot to grow (or shrink)

export function ApplyButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    if (!btn || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0, h = 0, dpr = 1;
    let on = false;
    let from = 0; // 0 = sweep starts at the left edge, 1 = at the right
    let t0 = 0, frame = 0;

    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = btn.clientWidth;
      h = btn.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#FFCC00";
      const cols = Math.floor(w / STEP), rows = Math.floor(h / STEP);
      const ox = (w - (cols - 1) * STEP) / 2, oy = (h - (rows - 1) * STEP) / 2;
      let moving = false;
      for (let c = 0; c < cols; c++) {
        // Position along the sweep, 0 where it starts and 1 where it ends.
        const u = cols > 1 ? c / (cols - 1) : 0;
        const along = from === 0 ? u : 1 - u;
        const start = along * SWEEP;
        const k = Math.min(1, Math.max(0, (t - start) / GROW));
        const e = 1 - Math.pow(1 - k, 3);
        const s = (on ? e : 1 - e) * DOT;
        if (k < 1) moving = true;
        if (s <= 0.05) continue;
        const x = ox + c * STEP;
        for (let r = 0; r < rows; r++) {
          ctx.fillRect(x - s / 2, oy + r * STEP - s / 2, s, s);
        }
      }
      if (moving) frame = requestAnimationFrame(tick);
    };

    const run = (enter: boolean, clientX: number) => {
      const b = btn.getBoundingClientRect();
      const side = clientX - b.left < b.width / 2 ? 0 : 1;
      on = enter;
      // In from the side the pointer entered; out toward the side it left by.
      from = enter ? side : 1 - side;
      btn.classList.toggle("is-on", enter);
      if (reduced) return;
      fit();
      cancelAnimationFrame(frame);
      t0 = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onEnter = (e: PointerEvent) => run(true, e.clientX);
    const onLeave = (e: PointerEvent) => run(false, e.clientX);
    const onFocus = () => {
      if (btn.matches(":focus-visible")) run(true, btn.getBoundingClientRect().left);
    };
    const onBlur = () => {
      if (on) run(false, btn.getBoundingClientRect().right);
    };
    btn.addEventListener("pointerenter", onEnter);
    btn.addEventListener("pointerleave", onLeave);
    btn.addEventListener("focus", onFocus);
    btn.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(frame);
      btn.removeEventListener("pointerenter", onEnter);
      btn.removeEventListener("pointerleave", onLeave);
      btn.removeEventListener("focus", onFocus);
      btn.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <button ref={btnRef} type="button" className="btn-apply" onClick={onClick}>
      <canvas ref={canvasRef} className="btn-apply-dots" aria-hidden="true" />
      <i className="btn-apply-corner tl" aria-hidden="true" />
      <i className="btn-apply-corner br" aria-hidden="true" />
      <span className="btn-apply-label">{children}</span>
    </button>
  );
}
