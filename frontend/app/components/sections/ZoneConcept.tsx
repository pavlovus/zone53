import React, { useState } from "react";
import { Zone53Paths } from "../ui/Zone53Logo";

type PillarKey = "tools" | "people" | "art";

interface Pillar {
  key: PillarKey;
  index: string;
  title: string;
  lead: string;
  desc: string;
}

const PILLARS: Pillar[] = [
  {
    key: "tools",
    index: "01",
    title: "Tools",
    lead: "Everything you need to build a robot.",
    desc: "Go from a first sketch to a working prototype without leaving the building: 3D printers, CNC machines, electronics benches, materials to play with and space to test.",
  },
  {
    key: "people",
    index: "02",
    title: "People",
    lead: "A small, friendly crew of robot designers and engineers.",
    desc: "People who love inventing new shapes and rethinking old ones. Designers and engineers work side by side every day, and there are only 53 seats.",
  },
  {
    key: "art",
    index: "03",
    title: "Art",
    lead: "A place where robots are treated like art.",
    desc: "How a robot looks, moves and feels matters just as much as what it can do. We look at every robot like a sculpture that moves.",
  },
];

// Diagram geometry (viewBox 600 x 600), echoing the founding sketch: two smaller circles on top
// (tools, people) and a larger one below (art), all overlapping in the middle, where ZONE 53 lives.
// Each label bends along the inside edge of its circle, in the part that belongs to that circle alone.
// TOOLS and PEOPLE mirror each other on the upper arcs (clockwise paths, letters toward the rim);
// ART runs along the bottom (counter-clockwise path, so it stays upright).
const CIRCLES: Record<PillarKey, { cx: number; cy: number; r: number; label: string; labelPath: string }> = {
  tools: { cx: 212, cy: 222, r: 150, label: "TOOLS", labelPath: "M 109.6 167.6 A 116 116 0 0 1 247.8 111.7" },
  people: { cx: 388, cy: 222, r: 150, label: "PEOPLE", labelPath: "M 352.2 111.7 A 116 116 0 0 1 490.4 167.6" },
  art: { cx: 300, cy: 380, r: 168, label: "ART", labelPath: "M 180.5 480.3 A 156 156 0 0 0 419.5 480.3" },
};

function ZoneDiagram({ active }: { active: PillarKey | null }) {
  const keys: PillarKey[] = ["tools", "people", "art"];

  return (
    <svg
      viewBox="0 0 600 600"
      className="zone-diagram w-full h-auto block"
      role="img"
      aria-labelledby="zone-diagram-title"
    >
      <title id="zone-diagram-title">
        Three overlapping circles, Tools, People and Art. Zone 53 is where all three meet.
      </title>
      <defs>
        {keys.map((k) => (
          <clipPath key={k} id={`zone-clip-${k}`}>
            <circle cx={CIRCLES[k].cx} cy={CIRCLES[k].cy} r={CIRCLES[k].r} />
          </clipPath>
        ))}
        {keys.map((k) => (
          <path key={k} id={`zone-label-${k}`} d={CIRCLES[k].labelPath} fill="none" />
        ))}
        <radialGradient id="zone-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFCC00" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFCC00" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Slow orbit rings: the outer "zone" boundary */}
      <g className="zone-orbit" aria-hidden="true">
        <circle cx="300" cy="300" r="286" fill="none" stroke="white" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="2 10" />
      </g>
      <g className="zone-orbit zone-orbit--reverse" aria-hidden="true">
        <circle cx="300" cy="300" r="270" fill="none" stroke="#FFCC00" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="60 420" />
      </g>

      {/* Pairwise overlaps: faint yellow */}
      <g aria-hidden="true">
        <g clipPath="url(#zone-clip-tools)">
          <circle cx={CIRCLES.people.cx} cy={CIRCLES.people.cy} r={CIRCLES.people.r} fill="#FFCC00" fillOpacity="0.07" />
          <circle cx={CIRCLES.art.cx} cy={CIRCLES.art.cy} r={CIRCLES.art.r} fill="#FFCC00" fillOpacity="0.07" />
        </g>
        <g clipPath="url(#zone-clip-people)">
          <circle cx={CIRCLES.art.cx} cy={CIRCLES.art.cy} r={CIRCLES.art.r} fill="#FFCC00" fillOpacity="0.07" />
        </g>
      </g>

      {/* Active circle fill */}
      {keys.map((k) => (
        <circle
          key={`fill-${k}`}
          cx={CIRCLES[k].cx}
          cy={CIRCLES[k].cy}
          r={CIRCLES[k].r}
          fill="#FFCC00"
          className="zone-circle-fill"
          style={{ opacity: active === k ? 0.1 : 0 }}
          aria-hidden="true"
        />
      ))}

      {/* The core: where all three meet */}
      <g aria-hidden="true">
        <circle cx="300" cy="282" r="90" fill="url(#zone-core-glow)" className="zone-core-glow" />
        <g clipPath="url(#zone-clip-tools)">
          <g clipPath="url(#zone-clip-people)">
            <circle cx={CIRCLES.art.cx} cy={CIRCLES.art.cy} r={CIRCLES.art.r} fill="#FFCC00" />
          </g>
        </g>
      </g>

      {/* Circle outlines: draw in on reveal */}
      {keys.map((k, i) => (
        <circle
          key={`ring-${k}`}
          cx={CIRCLES[k].cx}
          cy={CIRCLES[k].cy}
          r={CIRCLES[k].r}
          fill="none"
          stroke={active === k ? "#FFCC00" : "white"}
          strokeWidth={active === k ? 2.5 : 1.5}
          pathLength={1}
          className="zone-ring"
          style={{ "--ring-delay": `${i * 220}ms` } as React.CSSProperties}
          aria-hidden="true"
        />
      ))}

      {/* Labels bent along the inside edge of each circle */}
      {keys.map((k) => (
        <text
          key={`label-${k}`}
          className="zone-label"
          fill={active === k ? "#FFCC00" : "white"}
          aria-hidden="true"
        >
          <textPath href={`#zone-label-${k}`} startOffset="50%" textAnchor="middle">
            {CIRCLES[k].label}
          </textPath>
        </text>
      ))}

      {/* Centre mark: the diamond 53 logo, in black on the yellow core. Drawn in a frame rotated 45deg,
          where the diamond is a plain square and the "53" (the wordmark's own numerals) reads diagonally. */}
      <g transform="translate(300 266) rotate(45)" fill="black" aria-hidden="true">
        <path fillRule="evenodd" d="M-32 -32 H32 V32 H-32 Z M-26.5 -26.5 V26.5 H26.5 V-26.5 Z" />
        <svg x="-21.5" y="-21.5" width="43" height="43" viewBox="1276 0 588 590" overflow="hidden">
          <Zone53Paths />
        </svg>
      </g>

      {/* Hairline crosshair ticks in the corners: blueprint feel */}
      <g stroke="white" strokeOpacity="0.3" strokeWidth="1" aria-hidden="true">
        <path d="M12 30 V12 H30" fill="none" />
        <path d="M570 12 H588 V30" fill="none" />
        <path d="M12 570 V588 H30" fill="none" />
        <path d="M570 588 H588 V570" fill="none" />
      </g>
    </svg>
  );
}

export function ZoneConcept() {
  const [active, setActive] = useState<PillarKey | null>(null);

  return (
    <section
      id="zone-concept"
      data-hud="THE ZONE"
      className="relative py-20 sm:py-32 bg-black/50 border-b border-[#222222] overflow-hidden"
      aria-label="What Zone 53 is: tools, people and art"
    >
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-12">
        <div data-reveal className="max-w-5xl mb-12 sm:mb-16">
          <h2 className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase text-white tracking-[0.01em] leading-[0.9] m-0">
            THREE CIRCLES <br />
            <span className="text-[#FFCC00]">ONE ZONE</span>
          </h2>
          <p className="font-sans text-sm sm:text-lg text-white/80 max-w-2xl font-normal leading-relaxed mt-6 mb-0">
            Zone 53 is a lab where robots get designed. It brings three things together in one place: the tools to build a robot, the people to dream it up, and a love for robots as art.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div data-reveal="scale" className="lg:col-span-6 xl:col-span-5 w-full max-w-[560px] mx-auto lg:mx-0">
            <ZoneDiagram active={active} />
          </div>

          <ol className="lg:col-span-6 xl:col-span-7 flex flex-col gap-1 bg-[#222222] border border-[#222222] list-none m-0 p-0">
            {PILLARS.map((p, i) => (
              <li
                key={p.key}
                data-reveal
                style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
                data-active={active === p.key ? "true" : undefined}
                className="zone-pillar cnc-card p-6 sm:p-8 group transition-colors"
                onMouseEnter={() => setActive(p.key)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(p.key)}
                onBlur={() => setActive(null)}
                tabIndex={0}
              >
                <span className="cnc-crosshair">+</span>
                <div className="flex gap-5 sm:gap-8 items-start">
                  <span className="font-display text-2xl sm:text-3xl font-black text-[#FFCC00] shrink-0 leading-none pt-1">
                    {p.index}
                  </span>
                  <div>
                    <h3 className="font-display text-3xl sm:text-4xl font-black uppercase text-white m-0 mb-3 tracking-[0.01em] group-hover:text-[#FFCC00] transition-colors">
                      {p.title}
                    </h3>
                    <p className="font-sans text-base sm:text-lg font-bold text-white leading-snug m-0 mb-2">
                      {p.lead}
                    </p>
                    <p className="font-sans text-sm sm:text-base text-[#D4D4D4] leading-relaxed font-normal m-0">
                      {p.desc}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
