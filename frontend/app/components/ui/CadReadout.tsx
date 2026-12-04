import React, { useEffect, useRef } from "react";

/**
 * A small CAD-style readout pinned to the bottom-left corner on desktop: live
 * cursor coordinates and the name of the section in view. Updated by writing
 * to the DOM directly, so pointer moves never re-render React.
 */
export function CadReadout() {
  const xyRef = useRef<HTMLSpanElement | null>(null);
  const secRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, "0");
    const onMove = (e: PointerEvent) => {
      if (xyRef.current) xyRef.current.textContent = `X ${pad(e.clientX)}  Y ${pad(e.clientY + window.scrollY)}`;
    };
    const onScroll = () => {
      const mid = window.innerHeight / 2;
      let label = "HANGAR";
      document.querySelectorAll<HTMLElement>("[data-hud]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) label = el.dataset.hud || label;
      });
      if (secRef.current) secRef.current.textContent = label;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="cad-readout hidden lg:flex" aria-hidden="true">
      <span className="text-[#FFCC00]">◆</span>
      <span ref={xyRef}>X 0000  Y 0000</span>
      <span className="text-white/30">//</span>
      <span ref={secRef}>HANGAR</span>
    </div>
  );
}
