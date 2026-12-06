import React, { useEffect, useRef } from "react";
import { rand, ROBOT_BUILDERS, type Shape } from "./ideaShapes";

/* --------------------------------------------------------------------------
   IdeaSpace: a field of point-cloud "ideas" (the robots from the sketches)
   that the camera keeps flying forward through.

   Each idea pops into shape out of scattered dots ahead, turns slowly as it
   drifts past, and now and then turns into another idea mid-flight or
   dissolves into dust and pops up again somewhere closer. Ideas burst back
   into dots as the camera flies by, then a new one is born ahead. Ideas stay out of the centre, where the copy
   sits. The pointer leaves the view alone: it pushes and swirls nearby
   dots, and a click sends out a shockwave.
   -------------------------------------------------------------------------- */

const FAR = 46; // where new ideas are born (scene units ahead)
const NEAR = 1.4; // ideas behind this are recycled
const DISSOLVE = 15.5; // robots closer than this fade into dust, before they get big
const BURST = 2.6; // depth over which that dust fades out
const SPEED = 1.3; // camera speed, units per second: a steady drift
const ASSEMBLE = 0.85; // seconds for an idea to pop into shape
const GATHER = 4.5; // how far out the dots start before they gather into shape
const YELLOW_SHARE = 0.4; // share of ideas drawn in Epikor yellow
const SPAWN_NEAR = 20; // new robots are born between these depths
const SPAWN_FAR = 24;
const END_DEPTH = 15.5; // where a robot reaches its chosen spot on screen and fades
const MORPH = 1.8; // seconds for an idea to turn into another
const FADE = 1.4; // seconds for a mid-flight dissolve

interface Idea {
  shape: number; // index into shapes[]
  x: number;
  y: number;
  z: number; // absolute depth along the flight path
  yaw: number;
  spin: number;
  tilt: number;
  born: number; // seconds
  yellow: boolean;
  scale: number;
  from: number; // shape it is turning from, while morphing
  fromYellow: boolean;
  morphAt: number; // when the current morph started, or -1
  fadeAt: number; // when a mid-flight dissolve started, or -1
  next: number; // when the next morph or dissolve may happen
  exitZ: number; // depth at which it would reach the screen edge: it dissolves before that
  waiting: boolean; // no free spot yet: hidden until one opens up
  retryAt: number;
}

export function IdeaSpace({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    // Each robot appears at most once on screen, and one design is always left
    // free so a robot can morph into something not already showing.
    const COUNT = 3; // robots alive at once: never more than three on screen
    const P = small ? 1200 : 1700; // points per idea
    const N = COUNT * P;
    const r = rand(53);
    const rnd = Math.random;

    /* ---------- shapes ---------- */
    const shapes: Shape[] = ROBOT_BUILDERS.map((b) => b(P, r));

    // Per point (shared by whichever idea occupies the slot): scatter direction and timing.
    const scatter = new Float32Array(N * 3);
    const delay = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2, e = Math.acos(rnd() * 2 - 1), m = 0.6 + rnd() * 2.2;
      scatter[i * 3] = Math.sin(e) * Math.cos(a) * m;
      scatter[i * 3 + 1] = Math.cos(e) * m;
      scatter[i * 3 + 2] = Math.sin(e) * Math.sin(a) * m;
      delay[i] = rnd();
    }

    /* ---------- ideas ---------- */
    let travel = 0; // how far the camera has flown
    let clock = 0;
    // A robot not on screen right now: not shown by any other idea, nor being
    // morphed away from, nor the one this idea is leaving.
    const pickShape = (self: Idea) => {
      const used = new Set<number>();
      if (self.shape !== undefined) used.add(self.shape);
      for (const o of ideas) {
        if (o === self || o.shape === undefined || o.waiting) continue;
        used.add(o.shape);
        if (o.morphAt >= 0) used.add(o.from);
      }
      const free: number[] = [];
      for (let i = 0; i < shapes.length; i++) if (!used.has(i)) free.push(i);
      if (free.length) return free[Math.floor(rnd() * free.length)];
      return (self.shape + 1) % shapes.length; // cannot happen with COUNT < shapes.length
    };
    const ideas: Idea[] = [];
    const place = (idea: Idea, z: number, born: number) => {
      // Choose where the robot should be on screen when it fades (whole body
      // inside the frame, clear of the copy in the middle) and work back to
      // its position in space; it drifts outward to that spot as the camera
      // moves. A spot is only taken if, for the whole flight, the robot never
      // touches any other robot on screen. If none is free, it waits.
      // Sizes vary: mostly large robots, some medium, none tiny. A large one
      // that finds no free spot tries again a size smaller before it waits.
      const MIN_SCALE = 1.7;
      let scale = rnd() < 0.35 ? MIN_SCALE + rnd() * 0.5 : 2.5 + rnd() * 1.0;
      let R = 0;
      const zr = z - travel;
      const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
      const f = Math.min(cw, ch) * 0.95; // same projection as draw()
      // Depth at which any part of it would touch the screen edge.
      const exitDepth = (x: number, y: number) => Math.max((f * (Math.abs(x) + R)) / (cw * 0.5), (f * (Math.abs(y) + R)) / (ch * 0.5));
      const zEnd = END_DEPTH;
      // Everything on the page robots must keep clear of (marked data-avoid):
      // the copy, the wordmark, the seat map, Contact. In px from the centre.
      const box = canvas.getBoundingClientRect();
      const ccx = box.left + box.width / 2, ccy = box.top + box.height / 2;
      const avoid = Array.from(document.querySelectorAll("[data-avoid]"))
        .map((el) => el.getBoundingClientRect())
        .filter((b) => b.width > 0 && b.height > 0) // skip ones hidden at this screen size
        .map((b) => ({ x0: b.left - ccx, x1: b.right - ccx, y0: b.top - ccy, y1: b.bottom - ccy }));
      const GAP = 18; // breathing room around them, px
      let best = -Infinity, bx = 0, by = 0;
      for (;;) {
      R = scale * 1.1; // radius that holds the whole robot as it turns
      // How far out the end point may go so the whole robot still fits.
      const umax = Math.max(0.2, 0.96 - (R * f) / zEnd / (cw / 2));
      const vmax = Math.max(0.2, 0.96 - (R * f) / zEnd / (ch / 2));
      best = -Infinity;
      for (let t = 0; t < 90; t++) {
        const u = (rnd() * 2 - 1) * umax, v = (rnd() * 2 - 1) * vmax;
        // Clear of every marked element from birth to end, counting its size:
        // it slides outward from nearer the middle (by zEnd / depth).
        const clear = (zz: number) => {
          const k = zEnd / zz, px = u * k * (cw / 2), py = v * k * (ch / 2), pr = (R * f) / zz + GAP;
          for (const a of avoid) {
            const dx = Math.max(a.x0 - px, 0, px - a.x1), dy = Math.max(a.y0 - py, 0, py - a.y1);
            if (dx * dx + dy * dy < pr * pr) return false;
          }
          return true;
        };
        if (!clear(zr) || !clear((zr + zEnd) / 2) || !clear(zEnd)) continue;
        const x = (u * (cw / 2) * zEnd) / f;
        const y = (-v * (ch / 2) * zEnd) / f;
        // Smallest on-screen gap to any other robot over the whole flight, in
        // units of their summed radii: 1 means just touching.
        let score = Infinity;
        for (const o of ideas) {
          if (o === idea || o.z === undefined || o.waiting) continue;
          const dz = o.z - z;
          for (let k = 0; k <= 6; k++) {
            const zn = zr + (DISSOLVE - BURST - zr) * (k / 6); // this robot's depth at that moment
            const zo = zn + dz; // the other's
            if (zo < DISSOLVE - BURST || zo > SPAWN_FAR + 4) continue;
            const gap = Math.hypot(x / zn - o.x / zo, y / zn - o.y / zo);
            score = Math.min(score, gap / (R / zn + (o.scale * 1.1) / zo));
          }
        }
        if (score > best) {
          best = score;
          bx = x;
          by = y;
        }
        if (score > 1.5) break;
      }
      if (best >= 1.08 || scale <= MIN_SCALE + 0.05) break;
      scale = Math.max(MIN_SCALE, scale * 0.82);
      }
      if (best < 1.08) {
        // Nowhere free right now: stay hidden and try again shortly.
        idea.waiting = true;
        idea.retryAt = clock + 0.25;
        idea.z = z;
        if (idea.shape === undefined) idea.shape = pickShape(idea);
        return;
      }
      idea.waiting = false;
      idea.x = bx;
      idea.y = by;
      idea.exitZ = exitDepth(bx, by);
      idea.z = z;
      idea.yaw = rnd() * Math.PI * 2;
      idea.spin = (rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.3);
      idea.tilt = (rnd() - 0.5) * 0.5;
      idea.born = born;
      idea.shape = pickShape(idea);
      idea.yellow = rnd() < YELLOW_SHARE;
      idea.scale = scale;
      idea.from = idea.shape;
      idea.fromYellow = idea.yellow;
      idea.morphAt = -1;
      idea.fadeAt = -1;
      idea.next = born + ASSEMBLE + 1.5 + rnd() * 3.5;
    };
    for (let i = 0; i < COUNT; i++) {
      const idea = {} as Idea;
      // Spread through the depth at first, popping in one after another.
      place(idea, END_DEPTH + 3 + ((i + 0.5) / COUNT) * (SPAWN_FAR - END_DEPTH - 3), 0.05 + i * 0.05);
      ideas.push(idea);
    }

    /* ---------- background dust that streams past ---------- */
    const DUST = small ? 220 : 420;
    const dust = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dust[i * 3] = (rnd() - 0.5) * 30;
      dust[i * 3 + 1] = (rnd() - 0.5) * 20;
      dust[i * 3 + 2] = rnd() * FAR;
    }

    /* ---------- pointer ---------- */
    const offX = new Float32Array(N), offY = new Float32Array(N);
    const velX = new Float32Array(N), velY = new Float32Array(N);
    let dpr = 1, w = 1, h = 1;
    const mouse = { x: -1e6, y: -1e6, vx: 0, vy: 0, active: false };
    const blasts: { x: number; y: number; t: number }[] = [];
    const toCanvas = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return [(e.clientX - rect.left) * dpr, (e.clientY - rect.top) * dpr];
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = toCanvas(e);
      if (mouse.active) {
        mouse.vx = x - mouse.x;
        mouse.vy = y - mouse.y;
      }
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      // Ignore clicks on the button and links: they have their own job.
      const t = e.target as Element | null;
      if (t?.closest?.("a, button, input, textarea, [role=dialog]")) return;
      blasts.push({ x: mouse.x, y: mouse.y, t: clock });
    };
    const onLeave = () => {
      mouse.active = false;
      mouse.x = mouse.y = -1e6;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onLeave();
    };
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onUp, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
    }

    /* ---------- canvas ---------- */
    let img: ImageData | null = null;
    let buf: Uint8ClampedArray | null = null;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1); // crisp 1px dust, and a much lighter frame to push
      w = Math.max(1, Math.round(rect.width * dpr));
      h = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      img = ctx.createImageData(w, h);
      buf = img.data;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    let frame = 0;
    let last = performance.now();

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden || !buf || !img) return;
      if (!reduced) {
        clock += dt;
        travel += SPEED * dt;
      } else {
        clock = 10;
      }

      // The camera only drifts on its own; the pointer touches the dots, never the view.
      const yaw = Math.sin(clock * 0.11) * 0.04;
      const pitch = Math.cos(clock * 0.09) * 0.03;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cpt = Math.cos(pitch), spt = Math.sin(pitch);
      const fov = Math.min(w, h) * 0.95;
      const cx = w / 2, cy = h / 2;

      buf.fill(0);
      const W4 = w * 4;
      const splat = (px: number, py: number, rC: number, gC: number, bC: number, a: number, big: boolean) => {
        const x = px | 0, y = py | 0;
        if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1 || a <= 0.01) return;
        let i = y * W4 + x * 4;
        buf![i] += rC * a; buf![i + 1] += gC * a; buf![i + 2] += bC * a; buf![i + 3] = 255;
        if (big) {
          const a2 = a * 0.6;
          i += 4; buf![i] += rC * a2; buf![i + 1] += gC * a2; buf![i + 2] += bC * a2; buf![i + 3] = 255;
          i += W4; buf![i] += rC * a2; buf![i + 1] += gC * a2; buf![i + 2] += bC * a2; buf![i + 3] = 255;
          i -= 4; buf![i] += rC * a2; buf![i + 1] += gC * a2; buf![i + 2] += bC * a2; buf![i + 3] = 255;
        }
      };

      // Pointer forces for this frame.
      const R = (small ? 110 : 170) * dpr;
      const R2 = R * R;
      const PUSH = 3.4 * dpr;
      mouse.vx *= 0.82;
      mouse.vy *= 0.82;
      while (blasts.length && clock - blasts[0].t > 0.9) blasts.shift();

      // Dust streaming past.
      for (let i = 0; i < DUST; i++) {
        const j = i * 3;
        let z = dust[j + 2] - (reduced ? 0 : SPEED * dt);
        if (z < 0.5) z += FAR;
        dust[j + 2] = z;
        const x = dust[j], y = dust[j + 1];
        const xr = x * cyw - z * syw, zr = x * syw + z * cyw;
        const y2 = y * cpt - zr * spt, z2 = y * spt + zr * cpt;
        if (z2 < 0.3) continue;
        const s = fov / z2;
        splat(cx + xr * s, cy - y2 * s, 255, 255, 255, Math.min(0.5, (FAR - z) / FAR) * 0.7, false);
      }

      for (let o = 0; o < COUNT; o++) {
        const idea = ideas[o];
        if (idea.waiting) {
          if (clock >= idea.retryAt) place(idea, travel + SPAWN_NEAR + rnd() * (SPAWN_FAR - SPAWN_NEAR), clock);
          if (idea.waiting) continue;
        }
        let zr0 = idea.z - travel;
        if (zr0 < Math.max(DISSOLVE - BURST, idea.exitZ)) {
          place(idea, travel + SPAWN_NEAR + rnd() * (SPAWN_FAR - SPAWN_NEAR), clock);
          if (idea.waiting) continue;
          zr0 = idea.z - travel;
        }
        // Now and then, mid-flight: turn into another idea, or dissolve and pop up elsewhere.
        if (!reduced && clock > idea.next && idea.morphAt < 0 && idea.fadeAt < 0 && zr0 > Math.max(DISSOLVE, idea.exitZ) + 1.8) {
          if (rnd() < 0.65) {
            idea.from = idea.shape;
            idea.fromYellow = idea.yellow;
            idea.shape = pickShape(idea);
            idea.yellow = rnd() < YELLOW_SHARE;
            idea.morphAt = clock;
            idea.next = clock + MORPH + 1.5 + rnd() * 3.5;
          } else {
            idea.fadeAt = clock;
          }
        }
        if (idea.morphAt >= 0 && clock - idea.morphAt > MORPH + 0.8) {
          idea.morphAt = -1;
          idea.from = idea.shape;
          idea.fromYellow = idea.yellow;
        }
        if (idea.fadeAt >= 0 && clock - idea.fadeAt > FADE) {
          place(idea, travel + SPAWN_NEAR - 1 + rnd() * (SPAWN_FAR - SPAWN_NEAR), clock);
          if (idea.waiting) continue;
          zr0 = idea.z - travel;
        }
        const shape = shapes[idea.shape];
        if (!shape) continue;
        const morphing = idea.morphAt >= 0;
        const fromShape = morphing ? shapes[idea.from] ?? shape : shape;
        const mT = morphing ? (clock - idea.morphAt) / MORPH : 1;
        const fd = idea.fadeAt >= 0 ? clamp01((clock - idea.fadeAt) / FADE) : 0;
        const life = clock - idea.born;
        const assemble = clamp01(life / ASSEMBLE);
        // Burst into dots when flying past the camera, or before reaching the screen edge.
        const dissolve = Math.max(
          clamp01((DISSOLVE - zr0) / BURST),
          clamp01((idea.exitZ + 2.6 - zr0) / 2.6)
        );
        const fadeIn = clamp01((SPAWN_FAR + 2 - zr0) / 6);
        // The flat 53 logo sways to keep facing the camera; everything else turns all the way round.
        const rotY = idea.yaw + clock * idea.spin;
        const sc = idea.scale;
        const ry = Math.cos(rotY), sy = Math.sin(rotY), ct = Math.cos(idea.tilt), st = Math.sin(idea.tilt);
        const toY = idea.yellow ? 1 : 0, fromY = idea.fromYellow ? 1 : 0;
        const base = o * P;

        for (let k = 0; k < P; k++) {
          const gi = base + k;
          const j3 = k * 3, g3 = gi * 3;
          // Pop in: each dot flies from its scattered spot to its place, slightly staggered.
          const a = reduced ? 1 : easeOut(clamp01(assemble * 1.6 - delay[gi] * 0.6));
          // Morph: each dot travels from its spot in the old idea to the new one, bowing out mid-way.
          const m = morphing ? easeInOut(clamp01(mT * 1.45 - delay[gi] * 0.45)) : 1;
          const loose = (1 - a) * GATHER + dissolve * (1.2 + delay[gi] * 1.6) + Math.sin(Math.PI * m) * 1.1 + fd * (1.6 + delay[gi] * 2.4);
          const fp = morphing ? fromShape.pos : shape.pos;
          const lx = (fp[j3] + (shape.pos[j3] - fp[j3]) * m) * sc + scatter[g3] * loose;
          const ly = (fp[j3 + 1] + (shape.pos[j3 + 1] - fp[j3 + 1]) * m) * sc + scatter[g3 + 1] * loose;
          const lz = (fp[j3 + 2] + (shape.pos[j3 + 2] - fp[j3 + 2]) * m) * sc + scatter[g3 + 2] * loose;
          // Spin around the idea's own vertical axis, then tilt.
          const x1 = lx * ry + lz * sy;
          const z1 = -lx * sy + lz * ry;
          const y1 = ly * ct - z1 * st;
          const z1b = ly * st + z1 * ct;
          // World → camera.
          const X = idea.x + x1, Y = idea.y + y1, Z = zr0 + z1b;
          const xr = X * cyw - Z * syw, zr = X * syw + Z * cyw;
          const y2 = Y * cpt - zr * spt, z2 = Y * spt + zr * cpt;
          if (z2 < 0.25) continue;
          const s = fov / z2;
          let px = cx + xr * s, py = cy - y2 * s;

          // Pointer: push away with a swirl, plus click shockwaves; springs back home.
          let vx = velX[gi], vy = velY[gi];
          const qx = px + offX[gi], qy = py + offY[gi];
          const dx = qx - mouse.x, dy = qy - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2), f = (1 - d / R) * (1 - d / R) * PUSH;
            vx += (dx / d) * f - (dy / d) * f * 0.7 + mouse.vx * 0.09 * (1 - d / R);
            vy += (dy / d) * f + (dx / d) * f * 0.7 + mouse.vy * 0.09 * (1 - d / R);
          }
          for (let b = 0; b < blasts.length; b++) {
            const bl = blasts[b];
            const ring = (clock - bl.t) * 900 * dpr; // the shockwave's radius
            const ex = qx - bl.x, ey = qy - bl.y;
            const ed = Math.sqrt(ex * ex + ey * ey) || 1;
            const gap = Math.abs(ed - ring);
            if (gap < 60 * dpr) {
              const f = (1 - gap / (60 * dpr)) * 5 * dpr * (1 - (clock - bl.t) / 0.9);
              vx += (ex / ed) * f;
              vy += (ey / ed) * f;
            }
          }
          vx = (vx - offX[gi] * 0.03) * 0.9;
          vy = (vy - offY[gi] * 0.03) * 0.9;
          velX[gi] = vx;
          velY[gi] = vy;
          offX[gi] += vx;
          offY[gi] += vy;
          px += offX[gi];
          py += offY[gi];

          const depth = clamp01((FAR + 4 - z2) / 26);
          // Colour follows the morph: white ↔ Epikor yellow. Yellow reads darker, so it gets a boost.
          const yl = fromY + (toY - fromY) * m;
          const br = morphing ? fromShape.bright[k] + (shape.bright[k] - fromShape.bright[k]) * m : shape.bright[k];
          const alpha = br * fadeIn * depth * (1 - dissolve * dissolve) * (1 - fd * fd) * (0.75 + 0.25 * a) * 1.25 * (1 + 0.45 * yl);
          splat(px, py, 255, 255 - 51 * yl, 255 * (1 - yl), alpha, z2 < 10);
        }
      }

      ctx.putImageData(img, 0, 0);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className={`block w-full h-full ${className}`} aria-hidden="true" />;
}
