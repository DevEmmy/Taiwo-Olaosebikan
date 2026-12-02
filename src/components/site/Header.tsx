"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, PenLine, X } from "lucide-react";
import { NAV_LINKS, SHARE_PHOTOS, WRITE_TRIBUTE } from "./nav-links";

export function Header({ name, title }: { name: string; title: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  useEffect(() => setOpen(false), [pathname]);

  // Slides away while reading down the page; returns as soon as you scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 360);
        lastY = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,translate] duration-500 ease-[var(--ease-gentle)] focus-within:translate-y-0 motion-reduce:translate-y-0 ${
        scrolled ? "bg-ivory/92 shadow-[0_1px_0_rgba(81,70,59,0.1)] backdrop-blur-md" : "bg-ivory"
      } ${hidden && !open ? "-translate-y-full" : "translate-y-0"}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-charcoal focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label={`${name} — home`}>
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full border border-gold/60 font-serif text-lg italic text-earth transition-colors group-hover:border-gold-deep"
          >
            {initials}
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block font-serif text-lg text-charcoal">{name}</span>
            <span className="block text-[0.7rem] tracking-[0.18em] text-mist uppercase">{title}</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`relative rounded-full px-4 py-2 text-sm transition-colors ${
                isActive(l.href) ? "text-charcoal" : "text-mist hover:text-charcoal"
              }`}
            >
              {l.label}
              {isActive(l.href) && (
                <span aria-hidden className="absolute inset-x-4 -bottom-0.5 h-px bg-gold" />
              )}
            </Link>
          ))}
          <Link href={WRITE_TRIBUTE.href} className="btn btn-outline ml-3 min-h-11 py-2 text-[0.85rem]">
            <PenLine aria-hidden className="size-4 text-gold-deep" />
            {WRITE_TRIBUTE.label}
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href={WRITE_TRIBUTE.href}
            className="btn btn-outline min-h-11 px-4 py-2 text-[0.8rem]"
          >
            <PenLine aria-hidden className="size-4 text-gold-deep" />
            <span className="max-[360px]:sr-only">Tribute</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="grid size-11 place-items-center rounded-full text-charcoal hover:bg-sand/60"
          >
            <Menu aria-hidden className="size-6" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </div>

      {open && createPortal(
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="paper fixed inset-0 z-50 flex flex-col lg:hidden"
        >
          <div className="flex h-18 items-center justify-between px-5">
            <span className="font-serif text-lg text-charcoal">{name}</span>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-11 place-items-center rounded-full hover:bg-sand/60"
            >
              <X aria-hidden className="size-6" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <nav aria-label="Mobile" className="flex flex-1 flex-col justify-center gap-2 px-8 pb-16">
            {[...NAV_LINKS, SHARE_PHOTOS, WRITE_TRIBUTE].map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className="group flex items-baseline gap-4 border-b border-sand py-3.5 font-serif text-[2.1rem] leading-tight text-charcoal"
              >
                <span className="eyebrow w-6 text-[0.65rem]">{String(i + 1).padStart(2, "0")}</span>
                <span className={isActive(l.href) ? "italic text-gold-deep" : ""}>{l.label}</span>
              </Link>
            ))}
          </nav>
          <p className="px-8 pb-10 text-sm text-mist">{title}</p>
        </div>,
        document.body,
      )}
    </header>
  );
}
