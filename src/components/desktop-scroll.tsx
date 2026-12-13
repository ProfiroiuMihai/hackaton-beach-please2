"use client";

import { useEffect } from "react";

// On a laptop the app is a phone-sized frame in the middle of a black page, and only the frame scrolls.
// This makes the mouse wheel, the trackpad and the scroll keys work anywhere in the window: they move
// whatever list sits in the frame at that height. Over the frame itself the browser scrolls as usual.
export function DesktopScroll() {
  useEffect(() => {
    const frame = document.getElementById("app-frame");
    if (!frame) return;
    // The same test as the `framed:` variant in globals.css.
    const laptop = window.matchMedia("(min-width: 640px) and (hover: hover) and (pointer: fine)");
    let clickedInFrame = false;
    let snapLock = 0;

    // The scrollable box under the frame's centre line at height y, else the main page of the app.
    const target = (y: number) => {
      const r = frame.getBoundingClientRect();
      let el = document.elementFromPoint(r.left + r.width / 2, Math.min(Math.max(y, r.top + 1), r.bottom - 1));
      for (; el && el !== frame; el = el.parentElement) {
        const { overflowY } = getComputedStyle(el);
        if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) return el;
      }
      return document.getElementById("app-scroll");
    };

    const move = (el: Element, dy: number) => {
      // The clip feed snaps one clip per screen: one gesture moves one clip, not one per wheel tick.
      if (getComputedStyle(el).scrollSnapType.includes("y")) {
        const now = performance.now();
        const busy = now < snapLock;
        snapLock = now + 250;
        if (!busy) el.scrollBy({ top: Math.sign(dy) * el.clientHeight, behavior: "smooth" });
        return;
      }
      el.scrollBy({ top: dy });
    };

    const onWheel = (e: WheelEvent) => {
      if (!laptop.matches || e.ctrlKey || !e.deltaY || frame.contains(e.target as Node)) return;
      const el = target(e.clientY);
      if (el) move(el, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY);
    };

    const onPointerDown = (e: PointerEvent) => {
      clickedInFrame = frame.contains(e.target as Node);
    };

    // Until someone clicks inside the frame, the browser sends the scroll keys to the black page.
    const onKey = (e: KeyboardEvent) => {
      if (!laptop.matches || clickedInFrame || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      const el = target(window.innerHeight / 2);
      if (!el) return;
      const page = el.clientHeight * 0.85;
      const dy: Record<string, number> = {
        ArrowDown: 40,
        ArrowUp: -40,
        PageDown: page,
        PageUp: -page,
        " ": e.shiftKey ? -page : page,
        End: el.scrollHeight,
        Home: -el.scrollHeight,
      };
      if (!(e.key in dy)) return;
      e.preventDefault();
      move(el, dy[e.key]);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
