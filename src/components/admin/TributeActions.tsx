"use client";

import { useRouter } from "next/navigation";
import { Check, Pin, PinOff, Star, StarOff, Trash2, Undo2, X } from "lucide-react";
import {
  deleteTribute,
  setTributeFeatured,
  setTributePinned,
  setTributeStatus,
} from "@/app/admin/actions";
import type { TributeStatus } from "@/lib/constants";
import { ConfirmButton, Spinner, useAction } from "./ui";

export function TributeActions({
  id,
  status,
  featured,
  pinned = false,
  name,
  afterDelete,
  compact = false,
}: {
  id: string;
  status: TributeStatus;
  featured: boolean;
  pinned?: boolean;
  name: string;
  afterDelete?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const btn = `btn min-h-10 py-1.5 ${compact ? "px-3 text-xs" : "px-4 text-sm"}`;
  const refresh = () => router.refresh();

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <Spinner show={pending} />
      {status !== "approved" && (
        <button type="button" disabled={pending} onClick={() => run(() => setTributeStatus(id, "approved"), refresh)} className={`${btn} bg-[#2f6b48] text-white hover:bg-[#25573a]`}>
          <Check aria-hidden className="size-4" /> Approve
        </button>
      )}
      {status !== "rejected" && (
        <ConfirmButton
          disabled={pending}
          className={`${btn} btn-outline`}
          title="Reject this tribute?"
          description={`The tribute from ${name} will not be published${status === "approved" ? " and will be removed from the website" : ""}. You can approve it later if you change your mind.`}
          confirmLabel="Reject"
          onConfirm={() => run(() => setTributeStatus(id, "rejected"), refresh)}
        >
          <X aria-hidden className="size-4" /> Reject
        </ConfirmButton>
      )}
      {status !== "pending" && (
        <button type="button" disabled={pending} onClick={() => run(() => setTributeStatus(id, "pending"), refresh)} className={`${btn} btn-outline`}>
          <Undo2 aria-hidden className="size-4" /> Mark pending
        </button>
      )}
      {status === "approved" && (
        <button
          type="button"
          disabled={pending}
          aria-pressed={featured}
          onClick={() => run(() => setTributeFeatured(id, !featured), refresh)}
          className={`${btn} ${featured ? "bg-gold text-white hover:bg-gold-deep" : "btn-outline"}`}
        >
          {featured ? <StarOff aria-hidden className="size-4" /> : <Star aria-hidden className="size-4" />}
          {featured ? "Unfeature" : "Feature"}
        </button>
      )}
      {status === "approved" && (
        <button
          type="button"
          disabled={pending}
          aria-pressed={pinned}
          onClick={() => run(() => setTributePinned(id, !pinned), refresh)}
          className={`${btn} ${pinned ? "bg-charcoal text-ivory hover:bg-earth" : "btn-outline"}`}
          title="Show this tribute first on the homepage"
        >
          {pinned ? <PinOff aria-hidden className="size-4" /> : <Pin aria-hidden className="size-4" />}
          {pinned ? "Unpin" : "Pin to top of homepage"}
        </button>
      )}
      <ConfirmButton
        disabled={pending}
        className={`${btn} text-[#8a3f2f] hover:bg-[#f6e9e3]`}
        title="Delete permanently?"
        description={`The tribute from ${name}, and any photograph attached to it, will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete permanently"
        destructive
        onConfirm={() =>
          run(() => deleteTribute(id), (r) => {
            if (r.ok && afterDelete) router.push(afterDelete);
            else refresh();
          })
        }
      >
        <Trash2 aria-hidden className="size-4" /> Delete
      </ConfirmButton>
    </div>
  );
}

export function StatusBadge({ status, featured, pinned }: { status: TributeStatus; featured?: boolean; pinned?: boolean }) {
  const styles: Record<TributeStatus, string> = {
    pending: "bg-[#f3e3c3] text-[#6b4d16]",
    approved: "bg-[#dcebdf] text-[#24543a]",
    rejected: "bg-[#eedcd6] text-[#6e3324]",
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide uppercase ${styles[status]}`}>
        {status}
      </span>
      {pinned && (
        <span className="inline-flex items-center gap-1 rounded-full bg-charcoal px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide text-ivory uppercase">
          <Pin aria-hidden className="size-3" /> Pinned
        </span>
      )}
      {featured && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide text-white uppercase">
          <Star aria-hidden className="size-3" /> Featured
        </span>
      )}
    </span>
  );
}
