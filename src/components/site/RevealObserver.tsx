"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Toggles `.is-in` on every `[data-reveal]` element as it enters and leaves
 * the viewport, so content animates in, eases out when scrolled past, and
 * animates in again on return. New elements (load more, filters, page
 * changes) are picked up automatically.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const motionOk =
      "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!motionOk) return;
    const root = document.documentElement;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) {
            el.classList.add("is-in");
            el.removeAttribute("data-out");
          } else if (el.classList.contains("is-in") || !el.hasAttribute("data-out")) {
            el.classList.remove("is-in");
            el.setAttribute("data-out", e.boundingClientRect.top < 0 ? "above" : "below");
          }
        }
      },
      { rootMargin: "-6% 0px -6% 0px", threshold: 0 },
    );

    const seen = new WeakSet<Element>();
    const watch = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // Anything already on screen at first paint is shown at once, without a flash.
        if (!root.classList.contains("js-reveal")) {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
        }
        io.observe(el);
      });
    };

    watch(document);
    root.classList.add("js-reveal");

    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement) {
            if (n.matches("[data-reveal]")) watch(n.parentElement ?? document);
            else watch(n);
          }
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
