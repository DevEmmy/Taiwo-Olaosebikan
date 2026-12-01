"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import type { ActionResult } from "@/app/admin/actions";

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

type Toast = { id: number; kind: "success" | "error"; message: string };
const ToastContext = createContext<(kind: Toast["kind"], message: string) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-lg px-4 py-3 text-sm shadow-lg ${
              t.kind === "error" ? "bg-[#6e3324] text-white" : "bg-charcoal text-ivory"
            }`}
          >
            {t.kind === "error" ? (
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-gold" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}
              className="-m-1 rounded p-1 opacity-70 hover:opacity-100"
            >
              <X aria-hidden className="size-4" />
              <span className="sr-only">Dismiss</span>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/** Runs a server action inside a transition and reports the result as a toast. */
export function useAction() {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const run = useCallback(
    (fn: () => Promise<ActionResult>, onDone?: (r: ActionResult) => void) => {
      startTransition(async () => {
        try {
          const r = await fn();
          toast(r.ok ? "success" : "error", r.message ?? (r.ok ? "Saved." : "Something went wrong."));
          onDone?.(r);
        } catch {
          toast("error", "We couldn't reach the server. Please check your connection and try again.");
        }
      });
    },
    [toast],
  );
  return { run, pending };
}

// ---------------------------------------------------------------------------
// Confirmation dialog
// ---------------------------------------------------------------------------

export function ConfirmButton({
  children,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  onConfirm,
  className = "",
  disabled,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" disabled={disabled} className={className} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(92vw,28rem)] rounded-xl bg-paper p-0 text-charcoal shadow-2xl backdrop:bg-charcoal/50"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
      >
        <div className="p-6">
          <h2 className="font-serif text-2xl">{title}</h2>
          {description && <p className="mt-3 text-sm leading-relaxed text-earth">{description}</p>}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn btn-outline min-h-11 py-2" onClick={() => ref.current?.close()} autoFocus>
              Cancel
            </button>
            <button
              type="button"
              className={`btn min-h-11 py-2 ${destructive ? "bg-[#8a3f2f] text-white hover:bg-[#6e3324]" : "btn-primary"}`}
              onClick={() => {
                ref.current?.close();
                onConfirm();
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

export function PlaceholderBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#f3e3c3] px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide text-[#6b4d16] uppercase">
      Placeholder
    </span>
  );
}

export function Spinner({ show }: { show: boolean }) {
  return show ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null;
}

export function AdminField({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  htmlFor: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-mist">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-[#8a3f2f]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Warn before leaving with unsaved edits. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}

export function AdminPageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">{description}</p>}
      </div>
      {children}
    </div>
  );
}
