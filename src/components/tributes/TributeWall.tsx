"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2, X } from "lucide-react";
import type { PublicTribute } from "@/lib/types";
import { revealProps } from "@/components/site/Reveal";
import { track } from "@/lib/analytics";
import { Signature, formatSubmitted } from "./TributeLetter";

const PREVIEW = 260;

export function TributeWall({
  initial,
  hasMore: initialHasMore,
}: {
  initial: PublicTribute[];
  hasMore: boolean;
}) {
  const [tributes, setTributes] = useState(initial);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const readId = params.get("read");
  const [reading, setReading] = useState<PublicTribute | null>(null);

  useEffect(() => {
    if (!readId) {
      setReading(null);
      return;
    }
    const local = tributes.find((t) => t.id === readId);
    if (local) {
      setReading(local);
      return;
    }
    let cancelled = false;
    fetch(`/api/tributes/${encodeURIComponent(readId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((t: PublicTribute | null) => !cancelled && setReading(t))
      .catch(() => !cancelled && setReading(null));
    return () => {
      cancelled = true;
    };
  }, [readId, tributes]);

  const openTribute = (id: string) => {
    track("tribute_opened", { detail: id });
    router.replace(`${pathname}?read=${id}`, { scroll: false });
  };
  const close = useCallback(() => router.replace(pathname, { scroll: false }), [pathname, router]);

  async function loadMore() {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/tributes?page=${page + 1}`);
      if (!res.ok) throw new Error();
      const data: { tributes: PublicTribute[]; hasMore: boolean } = await res.json();
      setTributes((prev) => [...prev, ...data.tributes.filter((t) => !prev.some((p) => p.id === t.id))]);
      setHasMore(data.hasMore);
      setPage((p) => p + 1);
    } catch {
      setLoadError("We couldn't load more tributes. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
        {tributes.map((t, i) => {
          const long = t.message.length > PREVIEW;
          const preview = long ? `${t.message.slice(0, PREVIEW).replace(/\s+\S*$/, "")}…` : t.message;
          return (
            <li key={t.id} className="border-t border-sand-deep pt-8 pb-10" {...revealProps("up", (i % 3) * 0.12)}>
              <article aria-labelledby={`t-${t.id}`} className="flex h-full flex-col">
                <p className="text-xs tracking-wide text-mist">
                  <time dateTime={t.createdAt}>{formatSubmitted(t.createdAt)}</time>
                </p>
                <h3 id={`t-${t.id}`} className="mt-3 text-2xl leading-snug">
                  <a href={`/tributes/${t.id}`} className="hover:text-earth">
                    {t.title || `A tribute from ${t.contributorName.split(" ")[0]}`}
                  </a>
                </h3>
                <p className="mt-4 flex-1 whitespace-pre-line leading-relaxed text-earth">{preview}</p>
                <div className="mt-6 flex items-end justify-between gap-4">
                  <Signature tribute={t} />
                </div>
                {/* A real link (crawlable, shareable); opens in the reader without leaving the page. */}
                <a
                  href={`/tributes/${t.id}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    openTribute(t.id);
                  }}
                  className="link-underline mt-6 self-start text-sm font-medium text-charcoal"
                >
                  Read full tribute<span className="sr-only"> from {t.contributorName}</span>
                </a>
              </article>
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <div className="mt-12 text-center">
          <button type="button" onClick={loadMore} disabled={loading} className="btn btn-outline">
            {loading && <Loader2 aria-hidden className="size-4 animate-spin" />}
            {loading ? "Loading…" : "Load more tributes"}
          </button>
          {loadError && (
            <p role="alert" className="mt-4 text-sm text-[#8a3f2f]">
              {loadError}
            </p>
          )}
        </div>
      )}

      <TributeReader tribute={reading} onClose={close} />
    </>
  );
}

function TributeReader({ tribute, onClose }: { tribute: PublicTribute | null; onClose: () => void }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!tribute) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [tribute, onClose]);

  return (
    <AnimatePresence>
      {tribute && (
        <motion.div
          key="reader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.3 }}
          className="fixed inset-0 z-[60] overflow-y-auto bg-charcoal/55 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="flex min-h-full items-end justify-center sm:items-center sm:p-6">
            <motion.div
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-labelledby="reader-title"
              initial={{ y: reduce ? 0 : 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduce ? 0 : 16, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="paper relative w-full max-w-2xl rounded-t-2xl px-6 pt-14 pb-10 shadow-2xl sm:rounded-sm sm:px-14 sm:pt-16 sm:pb-14"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-earth hover:bg-sand/60"
              >
                <X aria-hidden className="size-5" />
                <span className="sr-only">Close tribute</span>
              </button>
              <p className="eyebrow">{formatSubmitted(tribute.createdAt)}</p>
              <h2 id="reader-title" className="mt-4 text-3xl leading-tight sm:text-4xl">
                {tribute.title || `A tribute from ${tribute.contributorName}`}
              </h2>
              <span aria-hidden className="mt-6 block h-px w-14 bg-gold" />
              {tribute.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tribute.imageUrl}
                  alt={`Photograph shared by ${tribute.contributorName}`}
                  className="mt-8 max-h-[60vh] w-full bg-sand object-contain"
                  loading="lazy"
                />
              )}
              <div className="letter mt-8 whitespace-pre-line">{tribute.message}</div>
              <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-sand pt-6">
                <Signature tribute={tribute} />
                <a href={`/tributes/${tribute.id}`} className="link-underline text-sm font-medium text-gold-deep">
                  Open & share this tribute
                </a>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
