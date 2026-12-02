"use client";

import { usePathname } from "next/navigation";

/** Soft fade between pages (keyed by path, so query-string changes don't replay it). */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="page-in">
      {children}
    </div>
  );
}
