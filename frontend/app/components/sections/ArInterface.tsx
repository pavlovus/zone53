import React, { useCallback, useEffect, useRef, useState } from "react";

/* --------------------------------------------------------------------------
   AR block: "the robot is the next personal computer, AR is its keyboard and
   mouse". An AR viewfinder over a floor in perspective: point at the floor to
   see the AR reticle, tap/click to send the robot there. Arrow keys work too.
   -------------------------------------------------------------------------- */

const VB_W = 800;
const VB_H = 500;
// Floor trapezoid: far edge (v=0) and near edge (v=1)
const FAR_Y = 190;
const NEAR_Y = 480;
const FAR_L = 230;
const FAR_R = 570;
const NEAR_L = 10;
const NEAR_R = 790;
// Real-world floor size shown in the HUD
const FLOOR_W_M = 6;
const FLOOR_D_M = 4;

type Pt = { u: number; v: number };

// Mild perspective: depth compresses toward the far edge.
const vToY = (v: number) => FAR_Y + (NEAR_Y - FAR_Y) * Math.pow(v, 1.35);
const yToV = (y: number) => Math.pow(Math.min(1, Math.max(0, (y - FAR_Y) / (NEAR_Y - FAR_Y))), 1 / 1.35);
const leftAt = (v: number) => FAR_L + (NEAR_L - FAR_L) * v;
const rightAt = (v: number) => FAR_R + (NEAR_R - FAR_R) * v;
const toScreen = ({ u, v }: Pt) => ({ x: leftAt(v) + (rightAt(v) - leftAt(v)) * u, y: vToY(v) });
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function toFloor(x: number, y: number): Pt | null {
  if (y < FAR_Y - 4 || y > NEAR_Y + 4) return null;
  const v = yToV(y);
  const u = (x - leftAt(v)) / (rightAt(v) - leftAt(v));
  if (u < -0.02 || u > 1.02) return null;
  return { u: clamp(u, 0.04, 0.96), v: clamp(v, 0.06, 0.96) };
}

function FloorGrid() {
  const lines: React.ReactNode[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const a = toScreen({ u, v: 0 });
    const b = toScreen({ u, v: 1 });
    lines.push(<line key={`u${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />);
  }
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    const a = toScreen({ u: 0, v });
    const b = toScreen({ u: 1, v });
    lines.push(<line key={`v${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />);
  }
  return (
    <g stroke="#FFCC00" strokeOpacity="0.22" strokeWidth="1">
      {lines}
    </g>
  );
}

function Robot({ pos, facing, moving }: { pos: Pt; facing: number; moving: boolean }) {
  const { x, y } = toScreen(pos);
  const s = 0.55 + 0.6 * pos.v; // nearer = bigger
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="0" rx="46" ry="11" fill="black" fillOpacity="0.55" />
      <g className={moving ? "ar-robot-bob" : ""}>
        {/* Wheels */}
        <rect x="-38" y="-20" width="16" height="20" rx="6" fill="#111" stroke="white" strokeWidth="2" />
        <rect x="22" y="-20" width="16" height="20" rx="6" fill="#111" stroke="white" strokeWidth="2" />
        {/* Body */}
        <rect x="-34" y="-74" width="68" height="60" rx="22" fill="#0b0b0b" stroke="white" strokeWidth="2.5" />
        {/* Head */}
        <rect x="-26" y="-112" width="52" height="40" rx="18" fill="#0b0b0b" stroke="white" strokeWidth="2.5" />
        <circle cx={facing * 9} cy="-92" r="7" fill="#FFCC00" />
        <circle cx={facing * 9} cy="-92" r="14" fill="#FFCC00" fillOpacity="0.15" />
        {/* Antenna */}
        <line x1="0" y1="-112" x2="0" y2="-128" stroke="white" strokeWidth="2.5" />
        <circle cx="0" cy="-132" r="4" fill={moving ? "#FFCC00" : "white"} />
      </g>
    </g>
  );
}

export function ArInterface() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [robot, setRobot] = useState<Pt>({ u: 0.5, v: 0.55 });
  const [target, setTarget] = useState<Pt | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [facing, setFacing] = useState(1);
  const [moving, setMoving] = useState(false);
  const [command, setCommand] = useState("READY");
  const robotRef = useRef(robot);
  const rafRef = useRef<number | null>(null);

  robotRef.current = robot;

  const toSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * VB_W, y: ((clientY - r.top) / r.height) * VB_H };
  };

  const sendTo = useCallback((to: Pt) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const from = robotRef.current;
    const dist = Math.hypot((to.u - from.u) * FLOOR_W_M, (to.v - from.v) * FLOOR_D_M);
    const duration = 500 + dist * 380;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTarget(to);
    setFacing(to.u >= from.u ? 1 : -1);
    setCommand(`ON MY WAY  ·  ${(to.u * FLOOR_W_M).toFixed(1)} M  ·  ${((1 - to.v) * FLOOR_D_M).toFixed(1)} M`);
    if (reduce) {
      setRobot(to);
      setMoving(false);
      return;
    }
    setMoving(true);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const k = ease(t);
      setRobot({ u: from.u + (to.u - from.u) * k, v: from.v + (to.v - from.v) * k });
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setMoving(false);
        setCommand("ARRIVED  ·  TAP AGAIN");
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    const p = toSvgPoint(e.clientX, e.clientY);
    setHover(p ? toFloor(p.x, p.y) : null);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const p = toSvgPoint(e.clientX, e.clientY);
    const f = p ? toFloor(p.x, p.y) : null;
    if (f) sendTo(f);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const d = 0.12;
    const base = target ?? robot;
    const next: Record<string, Pt> = {
      ArrowLeft: { u: base.u - d, v: base.v },
      ArrowRight: { u: base.u + d, v: base.v },
      ArrowUp: { u: base.u, v: base.v - d },
      ArrowDown: { u: base.u, v: base.v + d },
    };
    const n = next[e.key];
    if (!n) return;
    e.preventDefault();
    sendTo({ u: clamp(n.u, 0.04, 0.96), v: clamp(n.v, 0.06, 0.96) });
  };

  const robotScreen = toScreen(robot);
  const targetScreen = target ? toScreen(target) : null;
  const hoverScreen = hover ? toScreen(hover) : null;

  return (
    <section
      id="ar-interface"
      data-hud="AR INTERFACE"
      className="relative py-20 sm:py-32 bg-black/50 border-b border-[#222222] overflow-hidden"
      aria-label="AR: the keyboard and mouse of the robot"
    >
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div data-reveal className="lg:col-span-5">
            <h2 className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase text-white tracking-[0.01em] leading-[0.9] m-0">
              AR IS ITS <br />
              <span className="text-[#FFCC00]">KEYBOARD AND MOUSE</span>
            </h2>
            <p className="font-sans text-sm sm:text-lg text-white/80 font-normal leading-relaxed mt-6 mb-8">
              Think of a robot as your next computer. Instead of clicking a mouse, you just point, wave or talk, and the robot gets the job done in the real world. In our AR lab, teams design exactly that: how you tell a robot what to do, and how it shows you what it’s about to do. Try it: tap the floor.
            </p>
            <ul className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-px bg-[#222222] border border-[#222222]">
              {[
                ["01", "Control by gesture and voice"],
                ["02", "3D mapping of the space"],
                ["03", "Mixed reality testing"],
              ].map(([n, t]) => (
                <li key={n} className="cnc-card px-4 py-4 flex items-center gap-3">
                  <span className="font-mono text-xs text-[#FFCC00] font-bold">{n}</span>
                  <span className="font-sans text-sm text-white font-bold uppercase leading-tight">{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div data-reveal="scale" className="lg:col-span-7">
            <div className="ar-viewport relative chamfer-md overflow-hidden border border-[#333333] bg-[#050505]">
              <img
                src="/media/sector-ar-sandbox.jpg"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/80 pointer-events-none" aria-hidden="true" />

              <svg
                ref={svgRef}
                viewBox={`0 0 ${VB_W} ${VB_H}`}
                className="relative block w-full h-auto touch-none select-none ar-svg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC00]"
                role="application"
                aria-label="AR viewport. Click or tap the floor, or use the arrow keys, to send the robot."
                tabIndex={0}
                onPointerMove={onPointerMove}
                onPointerLeave={() => setHover(null)}
                onPointerDown={onPointerDown}
                onKeyDown={onKeyDown}
              >
                <FloorGrid />

                {/* Path from robot to target */}
                {targetScreen && moving && (
                  <line
                    x1={robotScreen.x}
                    y1={robotScreen.y}
                    x2={targetScreen.x}
                    y2={targetScreen.y}
                    stroke="#FFCC00"
                    strokeWidth="2"
                    strokeDasharray="6 8"
                    className="ar-path"
                  />
                )}

                {/* Target pin */}
                {targetScreen && (
                  <g transform={`translate(${targetScreen.x} ${targetScreen.y})`}>
                    <ellipse rx="26" ry="8" fill="none" stroke="#FFCC00" strokeWidth="2" className={moving ? "ar-pin-pulse" : ""} />
                    <ellipse rx="6" ry="2" fill="#FFCC00" />
                  </g>
                )}

                <Robot pos={robot} facing={facing} moving={moving} />

                {/* AR reticle following the pointer on the floor */}
                {hoverScreen && hover && (
                  <g transform={`translate(${hoverScreen.x} ${hoverScreen.y})`} pointerEvents="none">
                    <ellipse rx="34" ry="11" fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="4 5" className="ar-reticle" />
                    <path d="M-44 0 H-36 M36 0 H44" stroke="white" strokeWidth="1.5" />
                    <text x="0" y="-18" textAnchor="middle" className="ar-hud-text" fill="white">
                      {(hover.u * FLOOR_W_M).toFixed(1)} M · {((1 - hover.v) * FLOOR_D_M).toFixed(1)} M
                    </text>
                  </g>
                )}

                {/* Viewfinder brackets */}
                <g stroke="white" strokeWidth="2" fill="none" pointerEvents="none">
                  <path d="M20 50 V20 H50" />
                  <path d="M750 20 H780 V50" />
                  <path d="M20 450 V480 H50" />
                  <path d="M750 480 H780 V450" />
                </g>
                <g pointerEvents="none">
                  <circle cx="40" cy="38" r="4" fill="#FF2A2A" className="ar-rec" />
                  <text x="52" y="42" className="ar-hud-text" fill="white">AR VIEW  ·  TAP THE FLOOR</text>
                  <text x="760" y="42" textAnchor="end" className="ar-hud-text" fill="#FFCC00">{command}</text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
