"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

/**
 * Records a page view on every route change. On the first page of a visit it
 * also notes where the visitor came from: ?ref=… / ?utm_source=… (e.g. a QR
 * code or a shared link) or the referring site.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let first = false;
    try {
      first = !sessionStorage.getItem("memorial:visit");
      sessionStorage.setItem("memorial:visit", "1");
    } catch {
      first = false;
    }
    const params = new URLSearchParams(window.location.search);
    const source = params.get("ref") || params.get("utm_source") || params.get("src") || undefined;
    track("page_view", {
      path: pathname,
      referrer: first ? document.referrer || undefined : undefined,
      source: first ? source : undefined,
    });
  }, [pathname]);
  return null;
}
