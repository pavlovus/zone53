import React from "react";

interface ThesisManifestoProps {
  onRequestAccess: () => void;
}

export function ThesisManifesto({ onRequestAccess }: ThesisManifestoProps) {
  return (
    <section data-hud="THESIS" className="relative py-20 sm:py-32 bg-black/50 border-b border-[#222222]">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* The Macro-Statement */}
        <div data-reveal className="max-w-6xl mb-16 sm:mb-24">
          <h2 className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase text-white tracking-[0.01em] leading-[0.9] m-0">
            MOST ROBOTS ARE ENGINEERED <br />
            <span className="text-[#FFCC00]">OURS ARE DESIGNED</span>
          </h2>
        </div>

        {/* Detailed 3-Column Tactical Briefing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-1 bg-[#222222] border border-[#222222]">
          {/* Card 1 */}
          <div
            data-reveal
            className="cnc-card p-8 sm:p-10 flex flex-col justify-between group"
          >
            <span className="cnc-crosshair">+</span>
            <div>
              <span className="font-display text-2xl font-black text-[#FFCC00] block mb-4">
                01
              </span>
              <h3 className="font-sans text-xl sm:text-2xl font-bold text-white mb-4 uppercase group-hover:text-[#FFCC00] transition-colors">
                Our Mission
              </h3>
              <p className="font-sans text-sm sm:text-base text-[#D4D4D4] leading-relaxed font-normal">
                Robots will soon be part of everyday life at home. They should be something people enjoy living with, not cold lab machines. We’re putting the tools, the people and the funding in one hangar, so new startups can{" "}
                <span className="text-[#FFCC00] font-semibold">change the world of atoms</span>
                {" "}with robots people actually love.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div
            data-reveal
            className="reveal-stagger-1 cnc-card p-8 sm:p-10 flex flex-col justify-between group"
          >
            <span className="cnc-crosshair">+</span>
            <div>
              <span className="font-display text-2xl font-black text-[#FFCC00] block mb-4">
                02
              </span>
              <h3 className="font-sans text-xl sm:text-2xl font-bold text-white mb-4 uppercase group-hover:text-[#FFCC00] transition-colors">
                How Can You Join Us?
              </h3>
              <p className="font-sans text-sm sm:text-base text-[#D4D4D4] leading-relaxed font-normal">
                Every member gets an access card, your key to the hangar. There are two ways to get one: become a{" "}
                <button
                  type="button"
                  onClick={onRequestAccess}
                  className="text-[#FFCC00] font-semibold underline underline-offset-4 decoration-[#FFCC00]/50 hover:decoration-[#FFCC00] bg-transparent border-0 p-0 cursor-pointer font-[inherit]"
                >
                  sponsor or a partner
                </button>
                , or pitch your robot idea to{" "}
                <a
                  href="https://www.linkedin.com/in/tymofii-gusak-941271350/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#FFCC00] font-semibold underline underline-offset-4 decoration-[#FFCC00]/50 hover:decoration-[#FFCC00]"
                >
                  Tymofii Gusak<span className="sr-only"> (opens in new tab)</span>
                </a>
                . We only have 53 places for now.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div
            data-reveal
            className="reveal-stagger-2 cnc-card p-8 sm:p-10 flex flex-col justify-between group"
          >
            <span className="cnc-crosshair">+</span>
            <div>
              <span className="font-display text-2xl font-black text-[#FFCC00] block mb-4">
                03
              </span>
              <h3 className="font-sans text-xl sm:text-2xl font-bold text-white mb-4 uppercase group-hover:text-[#FFCC00] transition-colors">
                What Makes Us Different?
              </h3>
              <p className="font-sans text-sm sm:text-base text-[#D4D4D4] leading-relaxed font-normal">
                Most labs start with the tech and add a nice shell at the end. We start with how a robot should look, move and feel, and then build the tech around it. Designers and engineers work together from day one, and we love mixing existing tech in new ways. We leave the deep research to others;{" "}
                <span className="text-[#FFCC00] font-semibold">we’re here to make robots worth living with.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
