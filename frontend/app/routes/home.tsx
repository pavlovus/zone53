import React, { useState } from "react";
import { Zone53Logo } from "../components/ui/Zone53Logo";
import type { Route } from "./+types/home";
import { IdeaSpace } from "../components/ui/IdeaSpace";
import { DotLogo } from "../components/ui/DotLogo";
import { ApplyButton } from "../components/ui/ApplyButton";
import { ApplyModal } from "../components/ui/ApplyModal";
import { Cursor } from "../components/ui/Cursor";

const EMAIL = "tymofiigusak@epikor.eu";
const SEATS = 53;
const TAKEN = 3;

const TITLE = "ZONE 53 — A closed circle of 53 robotics visionaries";
const DESCRIPTION =
  "A closed circle of the world's 53 finest robotics visionaries. Robotics visionaries can apply to become one of the 53.";

export function meta({}: Route.MetaArgs) {
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    { name: "author", content: "Epikor" },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { name: "theme-color", content: "#000000" },
    { tagName: "link", rel: "canonical", href: "https://zone53.eu/" },
    { property: "og:site_name", content: "ZONE 53" },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://zone53.eu/" },
    { property: "og:title", content: TITLE },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:image", content: "https://zone53.eu/media/sky.webp" },
    { property: "og:image:alt", content: "ZONE 53" },
    { property: "og:locale", content: "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: TITLE },
    { name: "twitter:description", content: DESCRIPTION },
    { name: "twitter:image", content: "https://zone53.eu/media/sky.webp" },
  ];
}

/** 53 seats as small diamonds: the first three are taken. */
function SeatsGraph() {
  return (
    <figure className="m-0" aria-label={`${SEATS} seats in total, ${TAKEN} taken, ${SEATS - TAKEN} open`}>
      <div className="seats-mini" aria-hidden="true">
        {Array.from({ length: SEATS }, (_, i) => (
          <span key={i} className={`seat-mini ${i < TAKEN ? "is-taken" : ""}`} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </div>
      <figcaption className="mt-2.5 flex gap-3.5 font-mono text-[9px] tracking-[0.18em] uppercase text-white/40">
        <span><span className="text-white">{SEATS}</span> seats</span>
        <span className="flex items-center gap-2"><span className="seat-mini is-taken static-key" />{TAKEN} taken</span>
        <span className="flex items-center gap-2"><span className="seat-mini static-key" />{SEATS - TAKEN} open</span>
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const [applyOpen, setApplyOpen] = useState(false);
  return (
    <div className="relative min-h-[100svh] bg-black text-white overflow-hidden flex flex-col">
      {/* The idea space: robots, the hangar and the 53 logo, flown through */}
      <div className="absolute inset-0" aria-hidden="true">
        <IdeaSpace />
      </div>
      {/* A soft dark halo behind the copy keeps it readable */}
      <div className="hero-halo absolute inset-0 pointer-events-none" aria-hidden="true" />

      <header className="relative z-10 flex justify-center pt-7 sm:pt-9">
        <a href="/" className="block w-16 sm:w-20 text-white" aria-label="ZONE 53" data-avoid>
          <Zone53Logo />
        </a>
      </header>

      <main id="main-content" className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 py-24 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="hero-in mb-5 sm:mb-6" aria-hidden="true" data-avoid>
          <DotLogo className="w-[96px] h-[96px] sm:w-[116px] sm:h-[116px]" />
        </div>
        <h1 className="hero-title m-0 hero-in" data-avoid>
          <span className="hero-title-lead">A closed circle of the world's</span>{" "}
          <span className="hero-title-main">
            <span className="hero-53">53</span> finest robotics visionaries.
          </span>
        </h1>

        <div className="mt-9 sm:mt-10 hero-in" style={{ animationDelay: "140ms" }} data-avoid>
          <ApplyButton onClick={() => setApplyOpen(true)}>Apply</ApplyButton>
        </div>

        {/* Phones: under the button. Desktop: on the bottom line, below. */}
        <div className="md:hidden mt-8 sm:mt-9">
          <p className="manifesto hero-in m-0" style={{ animationDelay: "200ms" }} data-avoid>
            <span className="manifesto-label">Our manifesto</span>
            <span className="manifesto-text">Robotics is the art form of tomorrow.</span>
          </p>
        </div>
      </main>

      <div className="hidden md:flex absolute z-10 inset-x-0 bottom-8 justify-center pointer-events-none">
        <p className="manifesto manifesto-row hero-in m-0" style={{ animationDelay: "200ms" }} data-avoid>
          <span className="manifesto-label">Our manifesto</span>
          <span className="manifesto-text">Robotics is the art form of tomorrow.</span>
        </p>
      </div>

      <div className="absolute z-10 left-6 bottom-5 sm:left-10 sm:bottom-8 hero-in" style={{ animationDelay: "240ms" }} data-avoid>
        <SeatsGraph />
      </div>

      <a
        href={`mailto:${EMAIL}`}
        title={EMAIL}
        aria-label={`Contact: email ${EMAIL}`}
        data-avoid
        className="absolute z-10 right-6 bottom-5 sm:right-10 sm:bottom-8 font-sans text-xs sm:text-sm text-white/60 hover:text-[#FFCC00] underline underline-offset-4 decoration-white/30 hover:decoration-[#FFCC00] transition-colors"
      >
        Contact
      </a>

      <ApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} />
      <Cursor />
    </div>
  );
}
