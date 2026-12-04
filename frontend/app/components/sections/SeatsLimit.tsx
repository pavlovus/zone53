import React, { useState } from "react";
import { Numeral53 } from "../ui/Zone53Logo";
import { Button } from "../ui/Button";

interface SeatsLimitProps {
  onRequestAccess: () => void;
}

const SEATS = 53;
// Seats already taken (0-based): seats 01, 02 and 03.
const TAKEN = new Set([0, 1, 2]);
const FREE = SEATS - TAKEN.size;
const pad2 = (n: number) => String(n).padStart(2, "0");

/* --------------------------------------------------------------------------
   "Only 53 people can join": the membership limit as its own block. 53 diamond
   seats light up one after another when the block comes into view; hovering
   or focusing a seat reads out its number.
   -------------------------------------------------------------------------- */
export function SeatsLimit({ onRequestAccess }: SeatsLimitProps) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section
      id="seats"
      data-hud="53 SEATS"
      className="relative py-20 sm:py-32 bg-black/50 border-b border-[#222222] overflow-hidden"
      aria-label="Only 53 seats are available"
    >
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Copy */}
          <div data-reveal className="lg:col-span-6">
            <h2 className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase text-white tracking-[0.01em] leading-[0.9] m-0">
              ONLY <Numeral53 className="text-[#FFCC00]" title="53" /> SEATS <br />
              <span className="text-[#FFCC00]">ARE AVAILABLE</span>
            </h2>
            <p className="font-sans text-sm sm:text-lg text-white/80 font-normal leading-relaxed mt-6 mb-0 max-w-xl">
              We keep Zone 53 small on purpose. There are only 53 seats, and we pick every designer, engineer and founder ourselves. That way everyone knows each other, and every robot gets real attention from people who care.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#222222] border border-[#222222]">
              <div className="cnc-card p-5 sm:p-6">
                <span className="block font-mono text-[10px] tracking-widest uppercase text-[#FFCC00] mb-2">Option 1</span>
                <p className="font-sans text-sm sm:text-base text-white font-bold leading-snug m-0">
                  Become a sponsor or a partner.
                </p>
              </div>
              <div className="cnc-card p-5 sm:p-6">
                <span className="block font-mono text-[10px] tracking-widest uppercase text-[#FFCC00] mb-2">Option 2</span>
                <p className="font-sans text-sm sm:text-base text-white font-bold leading-snug m-0">
                  Pitch us your robot idea.
                </p>
              </div>
            </div>

            <div className="mt-8">
              <Button
                id="seats-apply-btn"
                variant="primary"
                size="lg"
                onClick={onRequestAccess}
                className="w-full sm:w-auto text-xs sm:text-sm"
              >
                APPLY FOR A SEAT ↗
              </Button>
            </div>
          </div>

          {/* Seat grid */}
          <div data-reveal="fade" className="lg:col-span-6 relative">
            <Numeral53 className="seats-bg-numeral absolute inset-0 m-auto w-[88%] h-auto pointer-events-none" />

            <div className="relative bg-[#070707]/80 border border-[#262626] chamfer-md p-5 sm:p-8 backdrop-blur-[2px]">
              <div className="flex justify-between items-center font-mono text-[10px] sm:text-[11px] tracking-widest uppercase text-white/50 mb-5 sm:mb-6">
                <span>Our 53 seats</span>
                <span className="text-[#FFCC00] tabular-nums" aria-live="polite">
                  {active === null
                    ? `${FREE} of ${SEATS} free`
                    : `Seat ${pad2(active + 1)} · ${TAKEN.has(active) ? "taken" : "free"}`}
                </span>
              </div>

              <ul className="seats-grid list-none m-0 p-0" aria-label="53 seats">
                {Array.from({ length: SEATS }, (_, i) => {
                  const taken = TAKEN.has(i);
                  return (
                    <li key={i} className="flex items-center justify-center">
                      <button
                        type="button"
                        className={`seat ${taken ? "is-taken" : ""} ${active === i ? "is-active" : ""}`}
                        style={{ "--seat-delay": `${i * 28}ms` } as React.CSSProperties}
                        aria-label={`Seat ${i + 1} of ${SEATS}, ${taken ? "taken" : "free: apply for this seat"}`}
                        aria-disabled={taken || undefined}
                        onMouseEnter={() => setActive(i)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(i)}
                        onBlur={() => setActive(null)}
                        onClick={taken ? undefined : onRequestAccess}
                      >
                        <span className="seat-diamond" aria-hidden="true" />
                        <span className="seat-number" aria-hidden="true">{pad2(i + 1)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 font-mono text-[10px] sm:text-[11px] tracking-widest uppercase text-white/50">
                <p className="m-0 flex items-center gap-2">
                  <span className="inline-block h-px w-6 bg-[#FFCC00]" aria-hidden="true" />
                  We choose every member ourselves
                </p>
                <div className="flex items-center gap-4" aria-hidden="true">
                  <span className="flex items-center gap-2"><span className="seat-key seat-key--free" />Free</span>
                  <span className="flex items-center gap-2"><span className="seat-key seat-key--taken" />Taken</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
