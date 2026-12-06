import React, { useEffect, useRef } from "react";

/* --------------------------------------------------------------------------
   Cursor: a tiny dot that tracks the pointer exactly, and a thin diamond
   outline that trails behind it. Over anything clickable the outline grows
   and turns yellow; it tightens while the button is held. Mouse / trackpad
   only: touch screens keep their default behaviour.
   -------------------------------------------------------------------------- */

const CLICKABLE = 'a, button, [role="button"], label[for], .stage-tile, summary, select';
const TEXT = 'input:not([type="radio"]):not([type="checkbox"]), textarea, [contenteditable="true"]';

export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("has-cursor");

    let x = -100, y = -100; // pointer
    let rx = -100, ry = -100; // trailing ring
    let frame = 0;
    let shown = false;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const k = reduced ? 1 : 0.2;
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    };
    frame = requestAnimationFrame(tick);

    const setState = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      const overText = !!el?.closest(TEXT);
      const overLink = !overText && !!el?.closest(CLICKABLE);
      document.documentElement.dataset.cursor = overText ? "text" : overLink ? "link" : "";
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        rx = x;
        ry = y;
        shown = true;
        document.documentElement.dataset.cursorShown = "true";
      }
      setState(e.target);
    };
    const onDown = () => (document.documentElement.dataset.cursorDown = "true");
    const onUp = () => delete document.documentElement.dataset.cursorDown;
    const onLeave = () => {
      shown = false;
      delete document.documentElement.dataset.cursorShown;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      document.documentElement.classList.remove("has-cursor");
      delete document.documentElement.dataset.cursor;
      delete document.documentElement.dataset.cursorShown;
      delete document.documentElement.dataset.cursorDown;
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true">
        <span />
      </div>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true">
        <span />
      </div>
    </>
  );
}
