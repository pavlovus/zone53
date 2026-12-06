import React, { useEffect, useRef } from "react";
import { buildLogo, rand, type Shape } from "./ideaShapes";

/* --------------------------------------------------------------------------
   DotLogo: the 53 logo as a small yellow point cloud above the title. Its
   dots gather from a loose cloud on load, then it sways gently; the dots
   shy away from the pointer and spring back.
   -------------------------------------------------------------------------- */

const P = 1500; // points
const GATHER = 1.1; // seconds for the dots to gather on load
const BLEED = 90; // the canvas reaches this far past the logo's box, so the loose cloud has no edge

export function DotLogo({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let logo: Shape | null = null;
    let disposed = false;

    const scatter = new Float32Array(P * 3);
    const delay = new Float32Array(P);
    for (let i = 0; i < P; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 2 - 1), m = 0.8 + Math.random() * 2.2;
      scatter[i * 3] = Math.sin(e) * Math.cos(a) * m;
      scatter[i * 3 + 1] = Math.cos(e) * m;
      scatter[i * 3 + 2] = Math.sin(e) * Math.sin(a) * m;
      delay[i] = Math.random();
    }
    const offX = new Float32Array(P), offY = new Float32Array(P);
    const velX = new Float32Array(P), velY = new Float32Array(P);

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const mouse = { x: -1e6, y: -1e6 };
    const onMove = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
    };
    const onLeave = () => (mouse.x = mouse.y = -1e6);
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

    let frame = 0, last = performance.now(), clock = 0, born = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      clock += Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!logo) return;

      const yaw = reduced ? 0 : Math.sin(clock * 0.7) * 0.28;
      const pitch = reduced ? 0 : Math.sin(clock * 0.5 + 1) * 0.08;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const box = Math.min(w, h) - BLEED * 2;
      const f = box * 1.7, cx = w / 2, cy = h / 2, D = 5;
      const fadeR = Math.min(w, h) / 2 - 4; // dots fade out before they reach the canvas edge
      const R = 30, PUSH = 2.2;
      const dot = Math.max(1.3, box / 75);
      const life = reduced ? 1 : (clock - born) / GATHER;
      ctx.fillStyle = "#FFCC00";

      for (let i = 0; i < P; i++) {
        const j = i * 3;
        const a = easeOut(clamp01(life * 1.5 - delay[i] * 0.5));
        const loose = 1 - a;
        const x = logo.pos[j] + scatter[j] * loose;
        const y = logo.pos[j + 1] + scatter[j + 1] * loose;
        const z = logo.pos[j + 2] + scatter[j + 2] * loose;
        const xr = x * cyw + z * syw, zr = -x * syw + z * cyw;
        const y2 = y * cp - zr * sp, z2 = y * sp + zr * cp + D;
        const s = f / z2;
        let px = cx + xr * s, py = cy - y2 * s;

        // Pointer push with a little swirl; springs back home.
        let vx = velX[i], vy = velY[i];
        const dx = px + offX[i] - mouse.x, dy = py + offY[i] - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R && d2 > 0.01) {
          const d = Math.sqrt(d2), q = (1 - d / R) * (1 - d / R) * PUSH;
          vx += (dx / d) * q - (dy / d) * q * 0.6;
          vy += (dy / d) * q + (dx / d) * q * 0.6;
        }
        vx = (vx - offX[i] * 0.05) * 0.86;
        vy = (vy - offY[i] * 0.05) * 0.86;
        velX[i] = vx;
        velY[i] = vy;
        offX[i] += vx;
        offY[i] += vy;
        px += offX[i];
        py += offY[i];

        const edge = Math.min(1, Math.max(0, (fadeR - Math.hypot(px - cx, py - cy)) / 40));
        ctx.globalAlpha = Math.min(1, logo.bright[i] * (0.45 + 0.55 * a)) * edge;
        if (ctx.globalAlpha <= 0) continue;
        ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
      }
      ctx.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);

    buildLogo(P, rand(53))
      .then((s) => {
        if (!disposed) {
          logo = s;
          born = clock;
        }
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <canvas
        ref={canvasRef}
        className="absolute pointer-events-none"
        style={{ left: -BLEED, top: -BLEED, width: `calc(100% + ${BLEED * 2}px)`, height: `calc(100% + ${BLEED * 2}px)` }}
      />
    </div>
  );
}
