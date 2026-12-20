"use client";

import { useEffect } from "react";

const DURATION = 350;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Anchor links on the website ("Jak funguje", "Pro koho", "Zpět nahoru" …) scroll to
 * their section in 350 ms with ease-out, as the prototype's Scroll Animate does.
 */
export function SmoothAnchors() {
  useEffect(() => {
    let frame = 0;
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href*='#']");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      history.pushState(history.state, "", url.hash);
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = scrollY;
      const end = Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight - innerHeight));
      cancelAnimationFrame(frame);
      if (reduce) {
        scrollTo(0, end);
        return;
      }
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / DURATION);
        scrollTo(0, start + (end - start) * easeOut(t));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    // Capture phase, so Next's Link does not jump to the section first.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
