import React from "react";
import { Button } from "../ui/Button";

interface BenefitsGridProps {
  onRequestAccess: () => void;
}

export function BenefitsGrid({ onRequestAccess }: BenefitsGridProps) {
  const privileges = [
    {
      index: "01",
      title: "Talk to every team",
      desc: "Chat directly with every team in the hangar, and with the other partners.",
    },
    {
      index: "02",
      title: "24/7 hangar access",
      desc: "Drop by the hangar any time, day or night.",
    },
    {
      index: "03",
      title: "All our events",
      desc: "Come to every demo day, design review and private showcase.",
    },
    {
      index: "04",
      title: "Host your own event",
      desc: "Run your own event here, with our team helping out.",
    },
    {
      index: "05",
      title: "Insider updates",
      desc: "Behind-the-scenes news and first looks at new robots, before anyone else.",
    },
    {
      index: "06",
      title: "Find great people",
      desc: "We help you find talented robot designers and engineers for your team.",
    },
    {
      index: "07",
      title: "Design help",
      desc: "Hands-on help with how your robot looks, moves and feels, from the first sketch to a working prototype.",
    },
    {
      index: "08",
      title: "Launch in Europe",
      desc: "We help you launch and sell your robot in Poland and across the EU.",
    },
  ];

  return (
    <section data-hud="PARTNERS"
      id="strategic-privileges"
      className="relative py-20 sm:py-32 bg-black/50 border-b border-[#222222]"
      aria-label="8 Strategic Privileges for Partners and Allocators"
    >
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Title */}
        <div data-reveal className="max-w-4xl mb-12 sm:mb-16">
          <h2 className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase text-white tracking-[0.01em] leading-[0.9] mb-6">
            SEE THE NEXT ROBOTS <br />
            <span className="text-[#FFCC00]">BEFORE ANYONE ELSE</span>
          </h2>
          <p className="font-sans text-sm sm:text-lg text-white/80 max-w-2xl font-normal leading-relaxed m-0">
            Here’s what you get as a partner.
          </p>
        </div>

        {/* The 8 Privileges Grid (Rigid 1px hairline dividing borders) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-1 bg-[#222222] border border-[#222222] mb-12 sm:mb-16">
          {privileges.map((item, index) => (
            <div
              key={item.index}
              data-reveal
              style={{
                "--reveal-delay": `${(index % 4) * 60 + Math.floor(index / 4) * 40}ms`,
              } as React.CSSProperties}
              className="cnc-card p-6 sm:p-8 flex flex-col justify-between group"
            >
              <span className="cnc-crosshair">+</span>
              <div>
                <span className="font-display text-2xl font-black text-[#FFCC00] block mb-4">
                  {item.index}
                </span>

                <h3 className="font-sans text-lg sm:text-xl font-bold text-white mb-3 uppercase group-hover:text-[#FFCC00] transition-colors">
                  {item.title}
                </h3>

                <p className="font-sans text-xs sm:text-sm text-[#D4D4D4] leading-relaxed font-normal">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Directive & CTA Trigger */}
        <div
          data-reveal
          className="p-8 sm:p-10 cnc-card border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-6 chamfer-md"
        >
          <div className="flex flex-col gap-2 max-w-xl">
            <h3 className="font-sans text-xl sm:text-2xl font-bold uppercase text-white m-0">
              PLACES ARE LIMITED
            </h3>
            <p className="font-sans text-xs sm:text-sm text-white/70 m-0">
              We work with a small group of partners, investors and robot makers. Want to be one of them?
            </p>
          </div>

          <Button
            id="privileges-request-access-btn"
            variant="primary"
            size="lg"
            onClick={onRequestAccess}
            className="w-full sm:w-auto text-xs sm:text-sm whitespace-nowrap"
          >
            BECOME A SPONSOR ↗
          </Button>
        </div>
      </div>
    </section>
  );
}
