"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Link2, Check, X } from "lucide-react";
import { GALLERY_CATEGORIES, galleryCategoryLabel } from "@/lib/constants";
import type { GalleryImage } from "@/lib/types";
import { revealProps } from "@/components/site/Reveal";
import { track } from "@/lib/analytics";

export function GalleryGrid({ images }: { images: GalleryImage[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const category = params.get("category") ?? "all";
  const photoId = params.get("photo");

  const available = useMemo(
    () => GALLERY_CATEGORIES.filter((c) => images.some((i) => i.category === c.value)),
    [images],
  );
  const visible = useMemo(
    () => (category === "all" ? images : images.filter((i) => i.category === category)),
    [images, category],
  );
  const index = photoId ? visible.findIndex((i) => i.id === photoId) : -1;
  const active = index >= 0 ? visible[index] : photoId ? images.find((i) => i.id === photoId) : undefined;
  const list = index >= 0 ? visible : images;
  const activeIndex = active ? list.indexOf(active) : -1;

  const setParams = useCallback(
    (next: { category?: string | null; photo?: string | null }) => {
      const sp = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(next)) {
        if (v === null || v === undefined || v === "all") sp.delete(k);
        else sp.set(k, v);
      }
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const open = (id: string) => {
    const img = images.find((i) => i.id === id);
    track("photo_opened", { detail: img?.caption || img?.imageUrl.split("/").pop() || id });
    setParams({ photo: id });
  };
  const close = useCallback(() => setParams({ photo: null }), [setParams]);
  const step = useCallback(
    (dir: 1 | -1) => {
      if (activeIndex < 0 || list.length < 2) return;
      const next = list[(activeIndex + dir + list.length) % list.length];
      setParams({ photo: next.id });
    },
    [activeIndex, list, setParams],
  );

  // Keyboard, scroll lock and focus handling for the lightbox.
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!active) return;
    lastFocus.current ??= document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Tab" && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll<HTMLElement>("button");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [active, close, step]);
  useEffect(() => {
    if (!active && lastFocus.current) {
      lastFocus.current.focus();
      lastFocus.current = null;
    }
  }, [active]);

  // Swipe on touch screens.
  const touchX = useRef<number | null>(null);

  const [copied, setCopied] = useState(false);
  async function copyLink() {
    if (!active) return;
    const url = `${window.location.origin}${pathname}?photo=${active.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard unavailable — the address bar already holds the link. */
    }
  }

  if (!images.length) return <GalleryEmpty />;

  return (
    <>
      {available.length > 1 && (
        <div role="toolbar" aria-label="Filter photographs by category" className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {[{ value: "all", label: "All" }, ...available].map((c) => {
              const selected = category === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    track("gallery_filtered", { detail: c.value });
                    setParams({ category: c.value, photo: null });
                  }}
                  className={`min-h-11 rounded-full border px-5 text-sm transition-colors ${
                    selected
                      ? "border-charcoal bg-charcoal text-ivory"
                      : "border-sand-deep text-earth hover:border-earth"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        Showing {visible.length} photograph{visible.length === 1 ? "" : "s"}
      </p>

      <ul className="mt-10 columns-2 gap-3 sm:gap-5 md:columns-3 xl:columns-4">
        {visible.map((img, i) => (
          <li key={img.id} className="mb-3 break-inside-avoid sm:mb-5" {...revealProps("mask", (i % 4) * 0.1)}>
            <button
              type="button"
              onClick={() => open(img.id)}
              className="group block w-full text-left"
              aria-label={`Open photograph${img.caption ? `: ${img.caption}` : ""}`}
            >
              <span
                className="relative block overflow-hidden bg-sand"
                style={{ aspectRatio: img.width && img.height ? `${img.width} / ${img.height}` : "4 / 5" }}
              >
                <Image
                  src={img.imageUrl}
                  alt={img.altText || img.caption || "Photograph from the family archive"}
                  fill
                  sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
                  loading={i < 6 ? "eager" : "lazy"}
                  className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-gentle)] group-hover:scale-[1.03]"
                />
              </span>
              {(img.caption || img.imageDate || img.contributedBy) && (
                <span className="mt-3 block px-0.5">
                  {img.caption && <span className="block font-serif text-lg leading-snug text-charcoal">{img.caption}</span>}
                  {(img.imageDate || img.contributedBy) && (
                    <span className="mt-1 block text-xs tracking-wide text-mist">
                      {[img.imageDate, img.contributedBy && `Shared by ${img.contributedBy}`].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {active && (
          <motion.div
            ref={dialogRef}
            key="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={active.caption || "Photograph"}
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            className="fixed inset-0 z-[60] flex flex-col bg-[#1d1b19]/97 text-ivory outline-none"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <p className="text-sm text-sand/80">
                {activeIndex + 1} / {list.length}
                <span className="ml-3 hidden sm:inline">{galleryCategoryLabel(active.category)}</span>
              </p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={copyLink} className="grid size-11 place-items-center rounded-full hover:bg-ivory/10">
                  {copied ? <Check aria-hidden className="size-5" /> : <Link2 aria-hidden className="size-5" />}
                  <span className="sr-only">{copied ? "Link copied" : "Copy link to this photograph"}</span>
                </button>
                <button type="button" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-ivory/10">
                  <X aria-hidden className="size-6" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-20">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-full"
                >
                  <Image
                    src={active.imageUrl}
                    alt={active.altText || active.caption || "Photograph from the family archive"}
                    fill
                    sizes="100vw"
                    className="object-contain"
                    priority
                  />
                </motion.div>
              </AnimatePresence>
              {list.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    className="absolute left-2 hidden size-12 place-items-center rounded-full bg-ivory/10 hover:bg-ivory/20 sm:grid"
                  >
                    <ChevronLeft aria-hidden className="size-6" />
                    <span className="sr-only">Previous photograph</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    className="absolute right-2 hidden size-12 place-items-center rounded-full bg-ivory/10 hover:bg-ivory/20 sm:grid"
                  >
                    <ChevronRight aria-hidden className="size-6" />
                    <span className="sr-only">Next photograph</span>
                  </button>
                </>
              )}
            </div>

            <div className="px-5 pt-4 pb-6 text-center sm:pb-8">
              {active.caption && <p className="mx-auto max-w-2xl font-serif text-xl text-ivory sm:text-2xl">{active.caption}</p>}
              {(active.imageDate || active.contributedBy) && (
                <p className="mt-1 text-sm text-sand/70">
                  {[active.imageDate, active.contributedBy && `Shared by ${active.contributedBy}`].filter(Boolean).join(" · ")}
                </p>
              )}
              {list.length > 1 && (
                <div className="mt-4 flex justify-center gap-3 sm:hidden">
                  <button type="button" onClick={() => step(-1)} className="grid size-12 place-items-center rounded-full bg-ivory/10">
                    <ChevronLeft aria-hidden className="size-6" />
                    <span className="sr-only">Previous photograph</span>
                  </button>
                  <button type="button" onClick={() => step(1)} className="grid size-12 place-items-center rounded-full bg-ivory/10">
                    <ChevronRight aria-hidden className="size-6" />
                    <span className="sr-only">Next photograph</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function GalleryEmpty() {
  const shapes = ["aspect-[4/5]", "aspect-[4/3]", "aspect-[3/4]", "aspect-square", "aspect-[4/3]", "aspect-[4/5]"];
  return (
    <div>
      <div className="mx-auto max-w-xl text-center">
        <p className="font-serif text-3xl text-charcoal">The album is being gathered.</p>
        <p className="prose-memorial mt-4">
          Photographs of his life will appear here as the family collects them. If you have a photograph of him,
          you can share it from the Share Photographs page.
        </p>
      </div>
      <ul aria-hidden className="mt-14 columns-2 gap-3 opacity-80 sm:gap-5 md:columns-3">
        {shapes.map((s, i) => (
          <li key={i} {...revealProps("mask", (i % 3) * 0.1)} className={`paper relative mb-3 break-inside-avoid sm:mb-5 ${s}`} style={{ backgroundColor: "var(--color-sand)", transitionDelay: `${(i % 3) * 0.1}s` }}>
            <span className="absolute inset-3 border border-gold/35" />
          </li>
        ))}
      </ul>
    </div>
  );
}
