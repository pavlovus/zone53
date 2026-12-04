import React, { useEffect, useRef, useState } from "react";
import { Numeral53 } from "../ui/Zone53Logo";

export function CautionRibbons() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
          } else {
            // Optional: reset if scrolled far above/below so it can re-fly in
            if (entry.boundingClientRect.top > window.innerHeight) {
              setIsInView(false);
            }
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(el);

    // Initial check on mount
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setIsInView(true);
    }

    return () => observer.disconnect();
  }, []);

  // Each ribbon repeats its phrase 15 times to ensure continuous coverage on ultra-wide 4K/5K displays.
  // "53" is drawn with the wordmark's own numerals (the display font subset has no digits).
  const only53 = (
    <>
      ONLY <Numeral53 /> PEOPLE CAN JOIN
    </>
  );
  const ribbonsData: { r: string; phrase: React.ReactNode; label: string }[] = [
    { r: "0", phrase: "ROBOTS WITH CHARACTER", label: "Robots with character" },
    { r: "1", phrase: only53, label: "Only 53 people can join" },
    { r: "2", phrase: "ROBOTS ARE ART", label: "Robots are art" },
  ];

  return (
    <section data-hud="MANIFESTO"
      ref={sectionRef}
      className="ribbon-stage relative py-24 sm:py-44 bg-black/50"
      aria-label="Caution Ribbons"
    >
      <div className="flex flex-col gap-6 sm:gap-10 -my-6 sm:-my-10 relative z-10">
        {ribbonsData.map((item) => (
          <div
            key={item.r}
            data-r={item.r}
            className={`legacy-ribbon w-[160vw] sm:w-[200vw] -ml-[30vw] sm:-ml-[25vw] py-3 sm:py-5 ${
              isInView ? "in" : ""
            }`}
          >
            <div className="flex items-center justify-center sm:justify-start whitespace-nowrap overflow-hidden font-display text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-[0.02em] text-black">
              <span className="sr-only">{item.label}</span>
              <span className="inline-block px-4" aria-hidden="true">
                {Array.from({ length: 15 }, (_, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && " // "}
                    {item.phrase}
                  </React.Fragment>
                ))}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
