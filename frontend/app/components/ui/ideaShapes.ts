/* --------------------------------------------------------------------------
   Point-cloud "ideas" for the ZONE 53 idea space: the hangar, the diamond 53
   logo, and robots drawn from the founders' sketches (Scout-Biped,
   Dome-Crawler, T-Bot Bicopter, the brim ball robot, Roger-01 and Dango).

   Every builder returns exactly `n` points with a brightness each, centred
   on the origin and scaled so the shape's largest side is SIZE units.
   -------------------------------------------------------------------------- */

export type Vec3 = [number, number, number];
export interface Shape {
  /** x, y, z per point */
  pos: Float32Array;
  /** 0..1 per point */
  bright: Float32Array;
  /** yellow (the logo) or white */
  yellow: boolean;
}

export const SIZE = 2.6;

export function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = { p: Vec3; b: number };
type R = () => number;

/* ---------- sampling helpers ---------- */

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec3): Vec3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** Two unit vectors perpendicular to n. */
function basis(n: Vec3): [Vec3, Vec3] {
  const nn = norm(n);
  const helper: Vec3 = Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(nn, helper));
  const v = cross(nn, u);
  return [u, v];
}

/** Ellipsoid surface; `yRange` limits the normalised height (-1 bottom … 1 top). */
function ellipsoid(out: Pt[], r: R, n: number, c: Vec3, rad: Vec3, b: number, yRange: [number, number] = [-1, 1]) {
  let placed = 0, guard = 0;
  while (placed < n && guard++ < n * 20) {
    const y = r() * 2 - 1;
    if (y < yRange[0] || y > yRange[1]) continue;
    const t = r() * Math.PI * 2;
    const k = Math.sqrt(1 - y * y);
    out.push({ p: [c[0] + Math.cos(t) * k * rad[0], c[1] + y * rad[1], c[2] + Math.sin(t) * k * rad[2]], b: b * (0.75 + r() * 0.35) });
    placed++;
  }
}

/** Cylinder surface between two points. */
function tube(out: Pt[], r: R, n: number, a: Vec3, z: Vec3, radius: number, b: number) {
  const d = sub(z, a);
  const [u, v] = basis(d);
  for (let i = 0; i < n; i++) {
    const t = r();
    const ang = r() * Math.PI * 2;
    const cu = Math.cos(ang) * radius, cv = Math.sin(ang) * radius;
    out.push({
      p: [a[0] + d[0] * t + u[0] * cu + v[0] * cv, a[1] + d[1] * t + u[1] * cu + v[1] * cv, a[2] + d[2] * t + u[2] * cu + v[2] * cv],
      b: b * (0.8 + r() * 0.3),
    });
  }
}

/** Straight line (bright edge). */
function line(out: Pt[], r: R, n: number, a: Vec3, z: Vec3, b = 1) {
  for (let i = 0; i < n; i++) {
    const t = r();
    out.push({ p: [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, a[2] + (z[2] - a[2]) * t], b: b * (0.8 + r() * 0.2) });
  }
}

/** Ring (or ellipse with rx/ry) around `normal`, optionally filled to a disc. */
function ring(out: Pt[], r: R, n: number, c: Vec3, normal: Vec3, rx: number, b = 1, fill = false, ry = rx) {
  const [u, v] = basis(normal);
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2;
    const k = fill ? Math.sqrt(r()) : 1 + (r() - 0.5) * 0.04;
    const x = Math.cos(t) * rx * k, y = Math.sin(t) * ry * k;
    out.push({ p: [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y], b: b * (0.8 + r() * 0.2) });
  }
}

/** Box surface plus its edges. */
function box(out: Pt[], r: R, n: number, c: Vec3, s: Vec3, b: number) {
  const [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const faces = Math.floor(n * 0.6);
  for (let i = 0; i < faces; i++) {
    const f = Math.floor(r() * 6);
    let x = (r() * 2 - 1) * hx, y = (r() * 2 - 1) * hy, z = (r() * 2 - 1) * hz;
    if (f === 0) x = hx; else if (f === 1) x = -hx; else if (f === 2) y = hy; else if (f === 3) y = -hy; else if (f === 4) z = hz; else z = -hz;
    out.push({ p: [c[0] + x, c[1] + y, c[2] + z], b: b * (0.7 + r() * 0.3) });
  }
  const e = Math.max(1, Math.floor((n - faces) / 12));
  const X = [-hx, hx], Y = [-hy, hy], Z = [-hz, hz];
  for (const y of Y) for (const z of Z) line(out, r, e, [c[0] - hx, c[1] + y, c[2] + z], [c[0] + hx, c[1] + y, c[2] + z]);
  for (const x of X) for (const z of Z) line(out, r, e, [c[0] + x, c[1] - hy, c[2] + z], [c[0] + x, c[1] + hy, c[2] + z]);
  for (const x of X) for (const y of Y) line(out, r, e, [c[0] + x, c[1] + y, c[2] - hz], [c[0] + x, c[1] + y, c[2] + hz]);
}

/** Centre on the bounding box, scale the largest side to SIZE, and fix the count to n. */
function finish(pts: Pt[], n: number, r: R, yellow = false): Shape {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const { p } of pts) {
    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
    z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]);
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const k = SIZE / Math.max(x1 - x0, y1 - y0, z1 - z0, 1e-6);
  // Shuffle, then trim or repeat so every shape has exactly n points.
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  const pos = new Float32Array(n * 3);
  const bright = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = pts[i % pts.length];
    pos[i * 3] = (q.p[0] - cx) * k;
    pos[i * 3 + 1] = (q.p[1] - cy) * k;
    pos[i * 3 + 2] = (q.p[2] - cz) * k;
    bright[i] = Math.min(1, q.b);
  }
  return { pos, bright, yellow };
}

/* ---------- the hangar ---------- */

export function buildHangar(n: number, r: R): Shape {
  const out: Pt[] = [];
  const W = 10, D = 7, WALL = 3.4, RIDGE = 4.7, RIB = 0.18;
  const hw = W / 2, hd = D / 2;
  const roofY = (x: number) => WALL + (RIDGE - WALL) * (1 - Math.abs(x) / hw);
  const rib = (v: number) => (r() < 0.6 ? Math.round(v / RIB) * RIB : v);
  type Rect = { x0: number; x1: number; y0: number; y1: number };
  const openings: Rect[] = [
    { x0: -1.95, x1: 0.6, y0: 0, y1: 2.6 },
    { x0: 1.55, x1: 3.45, y0: 0, y1: 2.2 },
    { x0: 3.7, x1: 4.3, y0: 0, y1: 1.65 },
    { x0: -4.15, x1: -3.0, y0: 2.15, y1: 2.8 },
    { x0: -4.15, x1: -3.0, y0: 0.6, y1: 1.25 },
  ];
  const inside = (x: number, y: number) => openings.some((o) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1);

  const e = Math.floor(n * 0.015);
  for (const z of [hd, -hd]) {
    line(out, r, e, [-hw, 0, z], [-hw, WALL, z]);
    line(out, r, e, [hw, 0, z], [hw, WALL, z]);
    line(out, r, e, [-hw, WALL, z], [0, RIDGE, z]);
    line(out, r, e, [0, RIDGE, z], [hw, WALL, z]);
    line(out, r, e, [-hw, 0, z], [hw, 0, z], 0.7);
  }
  for (const x of [-hw, hw]) {
    line(out, r, e, [x, WALL, -hd], [x, WALL, hd]);
    line(out, r, e, [x, 0, -hd], [x, 0, hd], 0.7);
  }
  line(out, r, e, [0, RIDGE, -hd], [0, RIDGE, hd]);
  for (const o of openings) {
    const k = Math.floor(n * 0.005);
    line(out, r, k, [o.x0, o.y0, hd], [o.x0, o.y1, hd]);
    line(out, r, k, [o.x1, o.y0, hd], [o.x1, o.y1, hd]);
    line(out, r, k, [o.x0, o.y1, hd], [o.x1, o.y1, hd]);
  }
  const rest = n - out.length;
  const front = Math.floor(rest * 0.3), side = Math.floor(rest * 0.2), roof = rest - front - side;
  for (let i = 0; i < front; i++) {
    const x = rib((r() - 0.5) * W), y = r() * RIDGE;
    if (y > roofY(x) || inside(x, y)) continue;
    out.push({ p: [x, y, hd], b: 0.5 + r() * 0.3 });
  }
  for (let i = 0; i < side; i++) out.push({ p: [r() < 0.5 ? -hw : hw, r() * WALL, rib((r() - 0.5) * D)], b: 0.35 + r() * 0.25 });
  for (let i = 0; i < roof; i++) {
    const x = (r() * 2 - 1) * hw;
    out.push({ p: [x, roofY(x), rib((r() - 0.5) * D)], b: 0.4 + r() * 0.3 });
  }
  return finish(out, n, r);
}

/* ---------- the diamond 53 logo (sampled from the artwork) ---------- */

export async function buildLogo(n: number, r: R): Promise<Shape> {
  const img = new Image();
  img.src = "/media/logo.webp";
  await img.decode();
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, S, S);
  const data = ctx.getImageData(0, 0, S, S).data;
  const out: Pt[] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 60) {
    const x = r() * S, y = r() * S;
    const i = (Math.floor(y) * S + Math.floor(x)) * 4;
    if (data[i + 3] < 128 || data[i + 2] > 120) continue;
    out.push({ p: [x - S / 2, S / 2 - y, (r() - 0.5) * 6], b: 0.85 });
  }
  return finish(out, n, r, true);
}

/* ---------- robots from the sketches ---------- */

/** Scout-Biped S1: round body, sensor dome with a single lens, battery pod, two jointed legs. */
export function buildBiped(n: number, r: R): Shape {
  const o: Pt[] = [];
  ellipsoid(o, r, n * 0.3, [0, 1.35, 0], [0.55, 0.62, 0.5], 0.55);
  ellipsoid(o, r, n * 0.13, [0, 1.82, 0], [0.48, 0.34, 0.46], 0.6, [0, 1]);
  ring(o, r, n * 0.04, [0, 1.82, 0], [0, 1, 0], 0.5);
  ring(o, r, n * 0.03, [0, 1.95, 0.44], [0, 0, 1], 0.13);
  ring(o, r, n * 0.02, [0, 1.95, 0.45], [0, 0, 1], 0.06);
  box(o, r, n * 0.05, [0.52, 1.45, 0], [0.14, 0.24, 0.34], 0.7);
  for (let i = 0; i < 4; i++) line(o, r, n * 0.006, [-0.2, 1.12 + i * 0.07, 0.5], [0.2, 1.12 + i * 0.07, 0.5], 0.8);
  for (const s of [-1, 1]) {
    const hip: Vec3 = [s * 0.22, 0.82, 0], knee: Vec3 = [s * 0.25, 0.47, 0.14], ankle: Vec3 = [s * 0.22, 0.12, -0.02];
    tube(o, r, n * 0.04, hip, knee, 0.06, 0.7);
    tube(o, r, n * 0.04, knee, ankle, 0.055, 0.7);
    for (const j of [hip, knee, ankle]) ring(o, r, n * 0.012, j, [1, 0, 0], 0.08);
    box(o, r, n * 0.035, [s * 0.22, 0.04, 0.06], [0.2, 0.07, 0.38], 0.7);
  }
  return finish(o, n, r);
}

/** Dome-Crawler: half-dome shell with a rim bumper, sensor visor, four fold-out legs on chunky wheels. */
export function buildCrawler(n: number, r: R): Shape {
  const o: Pt[] = [];
  ellipsoid(o, r, n * 0.32, [0, 0.75, 0], [0.82, 0.7, 0.82], 0.55, [0, 1]);
  ellipsoid(o, r, n * 0.08, [0, 0.75, 0], [0.6, 0.35, 0.6], 0.35, [-1, 0]);
  ring(o, r, n * 0.06, [0, 0.75, 0], [0, 1, 0], 0.88);
  ring(o, r, n * 0.03, [0, 0.82, 0], [0, 1, 0], 0.86, 0.7);
  // visor slot with two eyes
  for (let i = 0; i < 2; i++) line(o, r, n * 0.012, [-0.32, 1.12 + i * 0.13, 0.6 - i * 0.07], [0.32, 1.12 + i * 0.13, 0.6 - i * 0.07]);
  ring(o, r, n * 0.012, [-0.13, 1.18, 0.62], [0, 0.3, 1], 0.05);
  ring(o, r, n * 0.012, [0.13, 1.18, 0.62], [0, 0.3, 1], 0.05);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const root: Vec3 = [ca * 0.85, 0.72, sa * 0.85], knee: Vec3 = [ca * 1.22, 0.62, sa * 1.22], wheel: Vec3 = [ca * 1.3, 0.22, sa * 1.3];
    tube(o, r, n * 0.03, root, knee, 0.05, 0.7);
    tube(o, r, n * 0.03, knee, wheel, 0.05, 0.7);
    const ax: Vec3 = [ca, 0, sa];
    ring(o, r, n * 0.025, [wheel[0] + ca * 0.06, wheel[1], wheel[2] + sa * 0.06], ax, 0.2);
    ring(o, r, n * 0.025, [wheel[0] - ca * 0.06, wheel[1], wheel[2] - sa * 0.06], ax, 0.2);
    ring(o, r, n * 0.012, wheel, ax, 0.08, 0.9, true);
  }
  return finish(o, n, r);
}

/** T-Bot Bicopter: spherical cage body, carbon arms in a V, two ducted prop guards. */
/** T-Bot Bicopter (from the product render): a small ball body slung low
 *  between two thin arms that rise in a wide V to two large, thin, flat
 *  prop-guard rings. Each ring tilts up a little toward its outer end; a
 *  motor hub sits on its inner edge with a long two-blade propeller. */
export function buildBicopter(n: number, r: R): Shape {
  const o: Pt[] = [];
  const RB = 0.5; // body radius

  // Body: a ball with seams, a horizontal slot across the front and a camera below it.
  ellipsoid(o, r, n * 0.14, [0, 0, 0], [RB, RB, RB], 0.45);
  for (const a of [-0.55, 0, 0.55]) ring(o, r, n * 0.018, [0, 0, 0], [Math.cos(a), 0, Math.sin(a)], RB + 0.005, 0.55);
  const onBall = (x: number, y: number): Vec3 => [x, y, Math.sqrt(Math.max(0, RB * RB - x * x - y * y)) + 0.012];
  for (let i = 0; i < n * 0.035; i++) {
    // Rounded slot: outline of a capsule 0.5 wide, 0.07 tall, just under the equator.
    const t = r();
    const top = r() < 0.5;
    if (t < 0.8) o.push({ p: onBall(-0.22 + t / 0.8 * 0.44, top ? -0.0 : -0.07), b: 1 });
    else {
      const ang = r() * Math.PI, sgn = r() < 0.5 ? -1 : 1;
      o.push({ p: onBall(sgn * (0.22 + Math.sin(ang) * 0.035), -0.035 + Math.cos(ang) * 0.035), b: 1 });
    }
  }
  for (let i = 0; i < n * 0.022; i++) {
    // Camera: a small square window low on the front with a round lens.
    const e = r() * 4, k = e % 1, side = Math.floor(e), h = 0.075;
    const x = side === 0 ? -h + 2 * h * k : side === 1 ? h : side === 2 ? h - 2 * h * k : -h;
    const y = side === 0 ? -0.27 : side === 1 ? -0.27 - 2 * h * k : side === 2 ? -0.27 - 2 * h : -0.27 - 2 * h + 2 * h * k;
    o.push({ p: onBall(x, y), b: 0.9 });
  }
  ring(o, r, n * 0.008, onBall(0, -0.345), [0, 0, 1], 0.03, 1, true);

  for (const s of [-1, 1]) {
    // Ring geometry: centre, radius, upward tilt toward the outer end.
    const RR = 1.02, tilt = s * 0.14;
    const c: Vec3 = [s * 2.12, 1.4, 0];
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const onRing = (ang: number, rad = RR, dy = 0): Vec3 => {
      const lx = Math.cos(ang) * rad, lz = Math.sin(ang) * rad;
      return [c[0] + lx * ct - dy * st, c[1] + lx * st + dy * ct, c[2] + lz];
    };
    const innerAng = s > 0 ? Math.PI : 0; // the edge facing the body
    const hub = onRing(innerAng, RR * 0.9);

    // Arm: a thin tube from the ball's side, up in a V to the hub.
    const shoulder: Vec3 = [s * (RB - 0.02), 0.02, 0];
    tube(o, r, n * 0.075, shoulder, hub, 0.03, 1);
    ellipsoid(o, r, n * 0.012, shoulder, [0.05, 0.12, 0.08], 0.9); // clamp on the ball

    // Prop guard: a thin flat band (top and bottom edges) with a faint face.
    for (let i = 0; i < n * 0.1; i++) o.push({ p: onRing(r() * Math.PI * 2, RR, 0.025), b: 1 });
    for (let i = 0; i < n * 0.07; i++) o.push({ p: onRing(r() * Math.PI * 2, RR, -0.025), b: 0.85 });
    for (let i = 0; i < n * 0.03; i++) o.push({ p: onRing(r() * Math.PI * 2, RR, (r() - 0.5) * 0.05), b: 0.45 });
    // Two short struts from the hub out to the band on either side.
    line(o, r, n * 0.02, hub, onRing(innerAng + 0.75), 0.9);
    line(o, r, n * 0.02, hub, onRing(innerAng - 0.75), 0.9);

    // Motor hub and a long, thin two-blade propeller across the ring.
    ellipsoid(o, r, n * 0.012, [hub[0], hub[1] + 0.04, hub[2]], [0.06, 0.06, 0.06], 1);
    const pa = s > 0 ? 0.35 : -0.25; // blade angle in the ring's plane
    const bladeLen = RR * 0.92;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < n * 0.035; i++) {
        const u = r();
        const w = 0.08 * (1 - u) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4))); // tapered blade
        const off = (r() - 0.5) * w;
        const ang = innerAng + pa + (dir < 0 ? Math.PI : 0);
        const along = u * bladeLen;
        const bx = Math.cos(ang) * along - Math.sin(ang) * off;
        const bz = Math.sin(ang) * along + Math.cos(ang) * off;
        // Blade in the ring's tilted plane, starting at the hub.
        const hx = hub[0] - c[0], hz = hub[2] - c[2];
        const lx = (hx * ct + (hub[1] - c[1]) * st) + bx; // hub's local x plus blade
        o.push({ p: [c[0] + lx * ct - 0.06 * st, c[1] + lx * st + 0.06 * ct, c[2] + hz + bz], b: 0.95 });
      }
    }
  }
  return finish(o, n, r);
}

export function buildBrimBall(n: number, r: R): Shape {
  const o: Pt[] = [];
  ellipsoid(o, r, n * 0.3, [0, 0.8, 0], [0.8, 0.8, 0.8], 0.45, [-1, 0.15]);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 6;
    const pts: Pt[] = [];
    ring(pts, r, n * 0.02, [0, 0.8, 0], [Math.cos(a), 0, Math.sin(a)], 0.81, 0.7);
    for (const q of pts) if (q.p[1] < 0.9) o.push(q);
  }
  // brim: a shallow cone ring
  for (let i = 0; i < n * 0.18; i++) {
    const t = r() * Math.PI * 2, k = 0.72 + r() * 0.38;
    o.push({ p: [Math.cos(t) * k, 0.98 - (k - 0.72) * 0.25, Math.sin(t) * k], b: 0.6 + r() * 0.3 });
  }
  ring(o, r, n * 0.05, [0, 0.885, 0], [0, 1, 0], 1.1);
  ellipsoid(o, r, n * 0.2, [0, 1.0, 0], [0.68, 0.48, 0.68], 0.55, [0, 1]);
  // visor slot and side sensors
  ring(o, r, n * 0.04, [0, 1.25, 0.5], [0, 0.4, 1], 0.32, 1, false, 0.08);
  ring(o, r, n * 0.012, [-0.42, 1.12, 0.36], [-0.6, 0.2, 0.8], 0.06);
  ring(o, r, n * 0.012, [0.42, 1.12, 0.36], [0.6, 0.2, 0.8], 0.06);
  line(o, r, n * 0.01, [0, 1.48, 0], [0, 1.68, 0]);
  ring(o, r, n * 0.01, [0, 1.72, 0], [0, 0, 1], 0.05, 1, true);
  return finish(o, n, r);
}

/** Roger-01, the travel robot: crouched body, tall backpack, antenna to emergency services. */
export function buildRoger(n: number, r: R): Shape {
  const o: Pt[] = [];
  ellipsoid(o, r, n * 0.22, [0, 0.72, 0.05], [0.48, 0.42, 0.42], 0.55);
  ellipsoid(o, r, n * 0.1, [0, 0.92, 0.42], [0.26, 0.24, 0.22], 0.6);
  ring(o, r, n * 0.03, [0, 0.95, 0.62], [0, 0, 1], 0.14, 1, false, 0.08);
  box(o, r, n * 0.22, [0, 1.15, -0.42], [0.78, 1.0, 0.32], 0.55);
  line(o, r, n * 0.03, [0.28, 1.6, -0.25], [0.28, 2.35, -0.25]);
  ring(o, r, n * 0.04, [0.28, 2.48, -0.25], [0, 0, 1], 0.14);
  ring(o, r, n * 0.01, [0.28, 2.48, -0.25], [0, 0, 1], 0.03, 1, true);
  for (const s of [-1, 1]) {
    tube(o, r, n * 0.035, [s * 0.36, 0.6, 0.28], [s * 0.42, 0.08, 0.4], 0.07, 0.65);
    ellipsoid(o, r, n * 0.02, [s * 0.42, 0.06, 0.45], [0.1, 0.06, 0.13], 0.7);
    tube(o, r, n * 0.035, [s * 0.3, 0.5, -0.2], [s * 0.36, 0.06, -0.26], 0.075, 0.65);
    ellipsoid(o, r, n * 0.02, [s * 0.36, 0.05, -0.24], [0.1, 0.05, 0.13], 0.7);
  }
  return finish(o, n, r);
}

/** Dango: a round little body with two big eyes, a diamond belly, and flat feet. */
/** A frustum (tapered block): bottom size b at y0, top size t at y1, centred on (cx, cz). */
function frustum(out: Pt[], r: R, n: number, cx: number, cz: number, y0: number, y1: number, b: [number, number], t: [number, number], br: number) {
  for (let i = 0; i < n; i++) {
    const v = r();
    const hx = (b[0] + (t[0] - b[0]) * v) / 2, hz = (b[1] + (t[1] - b[1]) * v) / 2;
    const y = y0 + (y1 - y0) * v;
    const f = Math.floor(r() * 5);
    let x = (r() * 2 - 1) * hx, z = (r() * 2 - 1) * hz, yy = y;
    if (f === 0) x = hx; else if (f === 1) x = -hx; else if (f === 2) z = hz; else if (f === 3) z = -hz;
    else { yy = y0; x = (r() * 2 - 1) * (b[0] / 2); z = (r() * 2 - 1) * (b[1] / 2); }
    // Edges read brighter than faces.
    const edge = Math.abs(Math.abs(x) - hx) < 0.015 || Math.abs(Math.abs(z) - hz) < 0.015;
    out.push({ p: [cx + x, yy, cz + z], b: br * (edge ? 1.2 : 0.75) * (0.8 + r() * 0.2) });
  }
}

/** Dango, the penguin: a ball with a domed lid, a visor band with two big eyes,
 *  a collar and tie on the belly, oval flippers on the sides and two tapered feet. */
export function buildDango(n: number, r: R): Shape {
  const o: Pt[] = [];
  const RL = 1.0, RU = 0.97; // lower shell, upper (visor + lid)
  const SEAM = 0.03, LID = 0.56; // where the lip and the lid seam sit
  const shell = (rad: number, yMin: number, yMax: number, count: number, br: number) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 30) {
      const y = (r() * 2 - 1) * rad;
      if (y < yMin || y > yMax) continue;
      const t = r() * Math.PI * 2, k = Math.sqrt(rad * rad - y * y);
      o.push({ p: [Math.cos(t) * k, y, Math.sin(t) * k], b: br * (0.75 + r() * 0.35) });
      placed++;
    }
  };
  const front = (x: number, y: number, rad = RU, lift = 0.015): Vec3 => [x, y, Math.sqrt(Math.max(0, rad * rad - x * x - y * y)) + lift];
  const side = (sgn: number, y: number, z: number): Vec3 => [sgn * (Math.sqrt(Math.max(0, RL * RL - y * y - z * z)) + 0.02), y, z];

  // Body: lower shell, the visor band and the lid, each a touch different.
  shell(RL, -RL, SEAM, n * 0.2, 0.4);
  shell(RU, SEAM, LID, n * 0.1, 0.32);
  shell(RU, LID, RU, n * 0.08, 0.5);
  // The lip where the lower shell overlaps the upper, and the lid seam.
  ring(o, r, n * 0.07, [0, SEAM, 0], [0, 1, 0], RL * 1.03, 1);
  ring(o, r, n * 0.035, [0, SEAM - 0.04, 0], [0, 1, 0], RL * 1.0, 0.6);
  ring(o, r, n * 0.045, [0, LID, 0], [0, 1, 0], Math.sqrt(RU * RU - LID * LID) + 0.01, 0.85);

  // Eyes: big glowing white discs with dark pupils, and a little nose between them.
  for (const sgn of [-1, 1]) {
    const ex = sgn * 0.37, ey = 0.29, er = 0.17;
    for (let i = 0; i < n * 0.05; i++) {
      const t = r() * Math.PI * 2, k = Math.sqrt(r()) * er;
      const x = ex + Math.cos(t) * k, y = ey + Math.sin(t) * k;
      // Leave the pupil (offset toward the nose) dark.
      if (Math.hypot(x - (ex - sgn * 0.035), y - 0.005) < 0.07) continue;
      o.push({ p: front(x, y), b: 1 });
    }
    for (let i = 0; i < n * 0.03; i++) {
      const t = r() * Math.PI * 2;
      o.push({ p: front(ex + Math.cos(t) * (er + 0.03), ey + Math.sin(t) * (er + 0.03)), b: 0.9 });
    }
    // Pupil outline and its highlight.
    for (let i = 0; i < n * 0.012; i++) {
      const t = r() * Math.PI * 2;
      o.push({ p: front(ex - sgn * 0.035 + Math.cos(t) * 0.07, ey + 0.005 + Math.sin(t) * 0.07), b: 0.7 });
    }
    for (let i = 0; i < n * 0.004; i++) o.push({ p: front(ex - sgn * 0.01 + (r() - 0.5) * 0.03, ey + 0.035 + (r() - 0.5) * 0.03), b: 1 });
  }
  for (let i = 0; i < n * 0.008; i++) {
    const t = r() * Math.PI * 2, k = Math.sqrt(r());
    o.push({ p: front(Math.cos(t) * 0.05 * k, 0.24 + Math.sin(t) * 0.032 * k), b: 1 });
  }

  // Collar: two white triangles just under the lip.
  for (const sgn of [-1, 1]) {
    const A: [number, number] = [sgn * 0.06, -0.02], B: [number, number] = [sgn * 0.27, -0.02], Cc: [number, number] = [sgn * 0.08, -0.16];
    for (let i = 0; i < n * 0.02; i++) {
      let u = r(), v = r();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      o.push({ p: front(A[0] + (B[0] - A[0]) * u + (Cc[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (Cc[1] - A[1]) * v, RL), b: 0.95 });
    }
  }
  // Tie: a knot, then a long kite down the belly, filled and outlined.
  const tieW = (y: number) => (y > -0.12 ? 0.05 : y > -0.62 ? 0.05 + ((-0.12 - y) / 0.5) * 0.085 : 0.135 * ((y + 0.76) / 0.14));
  for (let i = 0; i < n * 0.06; i++) {
    const y = -0.03 - r() * 0.73, hw = tieW(y);
    o.push({ p: front((r() * 2 - 1) * hw, y, RL), b: 0.8 });
  }
  for (let i = 0; i < n * 0.03; i++) {
    const y = -0.03 - r() * 0.73, sgn = r() < 0.5 ? -1 : 1;
    o.push({ p: front(sgn * tieW(y), y, RL), b: 1 });
  }

  // Flippers: tall ovals set into each side.
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < n * 0.035; i++) {
      const t = r() * Math.PI * 2;
      o.push({ p: side(sgn, -0.18 + Math.sin(t) * 0.3, Math.cos(t) * 0.14), b: 1 });
    }
    for (let i = 0; i < n * 0.03; i++) {
      const t = r() * Math.PI * 2, k = Math.sqrt(r()) * 0.92;
      o.push({ p: side(sgn, -0.18 + Math.sin(t) * 0.3 * k, Math.cos(t) * 0.14 * k), b: 0.6 });
    }
  }

  // Feet: two tapered blocks the ball sits on.
  for (const sgn of [-1, 1]) frustum(o, r, n * 0.065, sgn * 0.4, 0.02, -1.2, -0.86, [0.52, 0.78], [0.34, 0.5], 0.75);

  return finish(o, n, r);
}

/** OKI: an A-frame body (a triangular prism with a rounded ridge and a lid
 *  seam), two oval eyes on the front slope, a tank track underneath, and on
 *  each side a pin carrying a flat triangular arm that ends in a two-finger
 *  gripper: one arm reaching down and forward, the other raised. */
export function buildOki(n: number, r: R): Shape {
  const o: Pt[] = [];
  const W = 1.5, H = 1.45, D = 1.5; // width (along the ridge), height, depth at the base
  const SEAM = 0.36; // lid seam, as a fraction down the slope
  // A point on the front (s = 1) or back (s = -1) slope: x across, t from the ridge (0) to the base (1).
  const slope = (sgn: number, x: number, t: number): Vec3 => [x, H * (1 - t), sgn * (D / 2) * t];

  for (const sgn of [-1, 1]) {
    // Slope faces: sparse skin, crisp outline.
    for (let i = 0; i < n * 0.1; i++) o.push({ p: slope(sgn, (r() - 0.5) * W, r()), b: 0.32 + r() * 0.15 });
    for (let i = 0; i < n * 0.03; i++) o.push({ p: slope(sgn, (r() - 0.5) * W, 1), b: 1 }); // bottom edge
    for (let i = 0; i < n * 0.025; i++) o.push({ p: slope(sgn, (r() - 0.5) * W, SEAM), b: 0.85 }); // lid seam
    // Side triangles.
    const sx = sgn * (W / 2);
    for (let i = 0; i < n * 0.05; i++) {
      const t = Math.sqrt(r()), z = (r() * 2 - 1) * (D / 2) * t;
      o.push({ p: [sx, H * (1 - t), z], b: 0.3 + r() * 0.12 });
    }
    for (let i = 0; i < n * 0.04; i++) {
      const t = r(), fb = r() < 0.5 ? -1 : 1;
      o.push({ p: [sx, H * (1 - t), fb * (D / 2) * t], b: 0.95 }); // sloped edges
    }
    for (let i = 0; i < n * 0.015; i++) o.push({ p: [sx, H * (1 - SEAM), (r() * 2 - 1) * (D / 2) * SEAM], b: 0.8 });
  }
  // Rounded ridge along the top.
  tube(o, r, n * 0.04, [-W / 2, H - 0.02, 0], [W / 2, H - 0.02, 0], 0.035, 1);

  // Eyes: vertical ovals on the upper front slope, densely filled so they read as features.
  for (const ex of [-0.26, 0.26]) {
    for (let i = 0; i < n * 0.03; i++) {
      const a = r() * Math.PI * 2, k = Math.sqrt(r());
      const [x, y, z] = slope(1, ex + Math.cos(a) * 0.07 * k, 0.19 + Math.sin(a) * 0.065 * k);
      o.push({ p: [x, y, z + 0.015], b: 1 });
    }
  }

  // Tank track: a stadium loop in side view, a little narrower than the body.
  const TW = 0.5, TL = 0.42, TR = 0.19, TY = -TR - 0.01;
  const loop = (u: number): [number, number] => {
    // Walk the stadium perimeter: top run, front arc, bottom run, back arc.
    const straight = 2 * TL, arc = Math.PI * TR, total = 2 * straight + 2 * arc;
    let d = u * total;
    if (d < straight) return [TY + TR, -TL + d];
    d -= straight;
    if (d < arc) { const a = d / TR; return [TY + Math.cos(a) * TR, TL + Math.sin(a) * TR]; }
    d -= arc;
    if (d < straight) return [TY - TR, TL - d];
    d -= straight;
    const a = d / TR;
    return [TY - Math.cos(a) * TR, -TL - Math.sin(a) * TR];
  };
  for (const sx of [-TW, TW]) {
    for (let i = 0; i < n * 0.035; i++) { const [y, z] = loop(r()); o.push({ p: [sx, y, z], b: 0.95 }); }
    // Side face of the track: filled, so it reads as one rounded block.
    for (let i = 0; i < n * 0.02; i++) {
      const [y, z] = loop(r()), k = Math.sqrt(r());
      o.push({ p: [sx, TY + (y - TY) * k, z * k], b: 0.35 });
    }
  }
  for (let i = 0; i < n * 0.05; i++) { const [y, z] = loop(r()); o.push({ p: [(r() * 2 - 1) * TW, y, z], b: 0.45 }); }

  // Arms: a pin out of each side, a flat tapering plate, then two gripper fingers.
  const arm = (sgn: number, dir: Vec3) => {
    const d = norm(dir);
    const pinA: Vec3 = [sgn * (W / 2), 0.5, 0.05], pinB: Vec3 = [sgn * (W / 2 + 0.14), 0.5, 0.05];
    tube(o, r, n * 0.012, pinA, pinB, 0.035, 1);
    // Plate plane: along d, and across it in the direction most perpendicular to the body side.
    // The plate faces mostly forward, so it reads as a flat triangle, not a stick.
    const side = norm(cross(d, [0.3, 0, 1]));
    const L = 0.8;
    const half = (u: number) => (u < 0.4 ? 0.12 + (u / 0.4) * 0.14 : 0.26 - ((u - 0.4) / 0.6) * 0.2); // widest a third of the way out
    for (let i = 0; i < n * 0.05; i++) {
      const u = r(), hw = half(u), v = (r() * 2 - 1) * hw;
      const edge = Math.abs(Math.abs(v) - hw) < 0.012 || u < 0.03;
      o.push({ p: [pinB[0] + d[0] * L * u + side[0] * v, pinB[1] + d[1] * L * u + side[1] * v, pinB[2] + d[2] * L * u + side[2] * v], b: edge ? 1 : 0.5 });
    }
    for (let i = 0; i < n * 0.03; i++) {
      // Plate outline, so it reads even edge-on.
      const u = r(), hw = half(u) * (r() < 0.5 ? -1 : 1);
      o.push({ p: [pinB[0] + d[0] * L * u + side[0] * hw, pinB[1] + d[1] * L * u + side[1] * hw, pinB[2] + d[2] * L * u + side[2] * hw], b: 1 });
    }
    // Gripper: two fingers that open slightly.
    const wrist: Vec3 = [pinB[0] + d[0] * L, pinB[1] + d[1] * L, pinB[2] + d[2] * L];
    for (const f of [-1, 1]) {
      const tip: Vec3 = [
        wrist[0] + d[0] * 0.3 + side[0] * f * 0.08,
        wrist[1] + d[1] * 0.3 + side[1] * f * 0.08,
        wrist[2] + d[2] * 0.3 + side[2] * f * 0.08,
      ];
      const base: Vec3 = [wrist[0] + side[0] * f * 0.035, wrist[1] + side[1] * f * 0.035, wrist[2] + side[2] * f * 0.035];
      tube(o, r, n * 0.012, base, tip, 0.015, 1);
    }
  };
  arm(-1, [-0.75, -0.45, 0.5]); // reaching down and forward
  arm(1, [0.5, 0.85, 0.1]); // raised

  return finish(o, n, r);
}

export const ROBOT_BUILDERS = [buildBiped, buildCrawler, buildBicopter, buildBrimBall, buildRoger, buildDango, buildOki];
