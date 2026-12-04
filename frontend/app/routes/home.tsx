import React, { useState, useEffect } from "react";
import type { Route } from "./+types/home";
import { Header } from "../components/sections/Header";
import { Hero } from "../components/sections/Hero";
import { CautionRibbons } from "../components/sections/CautionRibbons";
import { ZoneConcept } from "../components/sections/ZoneConcept";
import { ThesisManifesto } from "../components/sections/ThesisManifesto";
import { ArInterface } from "../components/sections/ArInterface";
import { SeatsLimit } from "../components/sections/SeatsLimit";
import { CadReadout } from "../components/ui/CadReadout";
import { FacilityVideo } from "../components/sections/FacilityVideo";
import { BenefitsGrid } from "../components/sections/BenefitsGrid";
import { EpikorEcosystem } from "../components/sections/EpikorEcosystem";
import { Footer } from "../components/sections/Footer";
import { TopSecretDossierModal } from "../components/dossier/TopSecretDossierModal";
import { WavyGridBackground } from "../components/webgl/WavyGridBackground";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "ZONE 53 — Robotics Design Lab | Warsaw" },
    {
      name: "description",
      content:
        "A robotics design lab in a 300 m² hangar near Warsaw, Poland. Everything you need to build a robot, a small crew of robot designers and engineers, and a love for robots as art. Only 53 seats. Run by Epikor.",
    },
    {
      name: "keywords",
      content:
        "Robot Design Lab, Robot Design, Industrial Design, Robot Art, Consumer Robotics, Robotics, Robotics Community, Augmented Reality, Hardware Incubator, Warsaw Robotics Lab, Epikor, Alien Bazaar, Deep Tech Hangar, Autonomous Robotics Poland, Europe Hardware VC, Robotics Proving Grounds",
    },
    { name: "author", content: "Epikor" },
    {
      name: "robots",
      content:
        "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    },
    { name: "theme-color", content: "#000000" },
    // Canonical link
    { tagName: "link", rel: "canonical", href: "https://zone53.eu/" },
    // Open Graph Social Meta
    { property: "og:site_name", content: "ZONE 53" },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://zone53.eu/" },
    {
      property: "og:title",
      content: "ZONE 53 — Robotics Design Lab | Warsaw",
    },
    {
      property: "og:description",
      content:
        "Where robots get designed. Tools, people and art under one roof, in a hangar near Warsaw. Only 53 seats. Run by Epikor.",
    },
    { property: "og:image", content: "https://zone53.eu/media/sky.webp" },
    { property: "og:image:width", content: "1920" },
    { property: "og:image:height", content: "1080" },
    {
      property: "og:image:alt",
      content: "ZONE 53 robot design lab near Warsaw",
    },
    { property: "og:locale", content: "en_US" },
    // Twitter / X Large Summary Card
    { name: "twitter:card", content: "summary_large_image" },
    {
      name: "twitter:title",
      content: "ZONE 53 — Robotics Design Lab | Warsaw",
    },
    {
      name: "twitter:description",
      content:
        "Where robots get designed. Tools, people and art under one roof, in a hangar near Warsaw. Only 53 seats. Run by Epikor.",
    },
    { name: "twitter:image", content: "https://zone53.eu/media/sky.webp" },
    {
      name: "twitter:image:alt",
      content: "ZONE 53 robot design lab near Warsaw",
    },
  ];
}

export default function Home() {
  const [isDossierOpen, setIsDossierOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll("[data-reveal]").forEach((el) => {
        el.classList.add("revealed");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px -40px 0px",
        threshold: 0.08,
      }
    );

    const observeAll = () =>
      document.querySelectorAll("[data-reveal]:not(.revealed)").forEach((el) => observer.observe(el));
    observeAll();

    // Also pick up blocks that mount later (dev hot reload, lazily rendered sections), so they never stay invisible.
    const mutations = new MutationObserver(observeAll);
    const main = document.getElementById("main-content");
    if (main) mutations.observe(main, { childList: true, subtree: true });

    // Safety net for fast scrolling: a block can jump from below the screen to above it between two frames
    // without ever "intersecting", so the observer never fires. Reveal anything whose top is already above
    // the bottom of the screen.
    let frame = 0;
    const sweep = () => {
      frame = 0;
      const limit = window.innerHeight;
      document.querySelectorAll("[data-reveal]:not(.revealed)").forEach((el) => {
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add("revealed");
          observer.unobserve(el);
        }
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sweep);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Cursor spotlight on every card: one delegated listener writes the pointer position into CSS vars.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.(".cnc-card") as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  const openDossier = () => setIsDossierOpen(true);
  const closeDossier = () => setIsDossierOpen(false);

  const scrollToFacility = () => {
    const el =
      document.getElementById("facility-video-frame") ||
      document.getElementById("facility-demo-video");
    if (el) {
      const rect = el.getBoundingClientRect();
      const header = document.querySelector("header");
      const headerHeight = header ? header.offsetHeight : window.innerWidth >= 640 ? 80 : 64;
      const visibleCenter = headerHeight + (window.innerHeight - headerHeight) / 2;
      const elementCenter = rect.top + rect.height / 2;
      const targetScrollY = window.scrollY + elementCenter - visibleCenter;

      window.scrollTo({
        top: Math.max(0, targetScrollY),
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    } else {
      const fallback = document.getElementById("facility-recon");
      if (fallback) fallback.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const schemaStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ResearchOrganization",
        "@id": "https://zone53.eu/#organization",
        "name": "ZONE 53",
        "url": "https://zone53.eu/",
        "logo": "https://zone53.eu/media/logo.webp",
        "image": "https://zone53.eu/media/sky.webp",
        "description":
          "A robotics design lab near Warsaw, Poland. It brings together the tools to build robots, a small crew of robot designers and engineers, and a love for robots as art. Run by Epikor.",
        "parentOrganization": {
          "@type": "Organization",
          "name": "Epikor",
          "url": "https://epikor.eu",
        },
        "sameAs": ["https://epikor.eu", "https://alienbazaar.com"],
      },
      {
        "@type": "Place",
        "@id": "https://zone53.eu/#facility",
        "name": "ZONE 53 Proving Grounds",
        "description":
          "A 300 m² hangar with everything you need to design and build robots, including an AR lab.",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Warsaw",
          "addressCountry": "PL",
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": 52.2297,
          "longitude": 21.0122,
        },
      },
      {
        "@type": "WebSite",
        "@id": "https://zone53.eu/#website",
        "url": "https://zone53.eu/",
        "name": "ZONE 53 — Robotics Design Lab | Warsaw",
        "publisher": {
          "@id": "https://zone53.eu/#organization",
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-black text-white relative flex flex-col selection:bg-[#FFCC00] selection:text-black">
      {/* Schema.org Structured Data (JSON-LD) for Google Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaStructuredData),
        }}
      />

      {/* Interactive WebGL Wavy Grid Canvas spanning the entire page (paused when modal open) */}
      <WavyGridBackground active={!isDossierOpen} />

      {/* Tactile Analog 35mm Film Grain / Titanium Material Texture Overlay */}
      <div className="tactical-noise" aria-hidden="true" />

      {/* Top Tactical HUD Header */}
      <Header onRequestAccess={openDossier} />

      {/* Main Flow Content */}
      <main id="main-content" className="flex-1 w-full flex flex-col relative z-10">
        {/* 1. Hero Scene: Fullscreen Warsaw Hangar Sky */}
        <Hero onRequestAccess={openDossier} onExploreFacility={scrollToFacility} />

        {/* 2. Industrial Caution Ribbons: Legacy Angled Slide-in */}
        <CautionRibbons />

        {/* 3. The Zone: three circles (tools, people, art) */}
        <ZoneConcept />

        {/* 4. Thesis: design first */}
        <ThesisManifesto onRequestAccess={openDossier} />

        {/* 5. Only 53 people can join: seat map */}
        <SeatsLimit onRequestAccess={openDossier} />

        {/* 6. Facility: demo video */}
        <FacilityVideo />

        {/* 7. AR lab: the robot's keyboard and mouse (interactive) */}
        <ArInterface />

        {/* 8. The 8 Strategic Privileges: Institutional Partner Mandates */}
        <BenefitsGrid onRequestAccess={openDossier} />

        {/* 9. Epikor Ecosystem: Warsaw Hardware Foundry */}
        <EpikorEcosystem />
      </main>

      {/* Footer Colophon */}
      <Footer />

      {/* CAD-style cursor + section readout (desktop) */}
      <CadReadout />

      {/* Flagship Conversion: Top-Secret Clearance Dossier Modal */}
      <TopSecretDossierModal isOpen={isDossierOpen} onClose={closeDossier} />
    </div>
  );
}
