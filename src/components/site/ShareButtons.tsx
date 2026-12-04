"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { whatsappInviteMessage, whatsappPhotoInviteMessage, whatsappShareUrl } from "@/lib/site";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23a8.2 8.2 0 0 1 8.23 8.24c0 4.54-3.7 8.23-8.22 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.17-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.76-1.84-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

/**
 * WhatsApp, native share and copy-link actions. URLs are built from the
 * address the visitor is actually on, so they always point at the deployed site.
 */
export function ShareButtons({
  name,
  variant = "invite",
  path = "/write-a-tribute",
  shareTitle,
  className = "",
  tone = "light",
}: {
  name: string;
  /** invite: "leave a tribute" message. photos: "share photographs" message. link: plain page link. */
  variant?: "invite" | "photos" | "link";
  path?: string;
  shareTitle?: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  const [origin, setOrigin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const url = origin ? `${origin}${path}` : path;
  const message =
    variant === "invite"
      ? whatsappInviteMessage(name, url)
      : variant === "photos"
        ? whatsappPhotoInviteMessage(name, url)
        : `In loving memory of ${name}. ${url}`;

  const detail = `${variant} ${path}`;

  async function nativeShare() {
    track("share_native", { detail });
    try {
      await navigator.share({ title: shareTitle ?? `In loving memory of ${name}`, text: message, url });
    } catch {
      // Cancelled by the visitor — nothing to do.
    }
  }

  async function copy() {
    track("copy_link", { detail });
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("textarea");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  const outline =
    tone === "dark"
      ? "border border-ivory/30 text-ivory hover:bg-ivory/10"
      : "btn-outline";

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a
        href={whatsappShareUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("share_whatsapp", { detail })}
        className="btn bg-[#1f7a4d] text-white hover:bg-[#186540]"
      >
        <WhatsAppIcon className="size-5" />
        Share on WhatsApp
      </a>
      {canShare && (
        <button type="button" onClick={nativeShare} className={`btn ${outline}`}>
          <Share2 aria-hidden className="size-4" />
          Share
        </button>
      )}
      <button type="button" onClick={copy} className={`btn ${outline}`} aria-live="polite">
        {copied ? <Check aria-hidden className="size-4" /> : <Link2 aria-hidden className="size-4" />}
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}
