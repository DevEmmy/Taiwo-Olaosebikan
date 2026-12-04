"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChartColumn,
  ExternalLink,
  FileText,
  Heart,
  ImagePlus,
  Images,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  MessageSquareHeart,
  X,
} from "lucide-react";
import { signOut } from "@/app/admin/actions";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/admin/tributes", label: "Tributes", icon: MessageSquareHeart, badge: true },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/photos", label: "Shared photos", icon: ImagePlus, photoBadge: true },
  { href: "/admin/content", label: "Memorial content", icon: FileText },
  { href: "/admin/story", label: "His Story", icon: BookOpen },
  { href: "/admin/timeline", label: "Timeline", icon: ListOrdered },
  { href: "/admin/legacy", label: "Legacy", icon: Heart },
];

export function AdminNav({ email, pending, pendingPhotos }: { email: string | null; pending: number; pendingPhotos: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {LINKS.map(({ href, label, icon: Icon, badge, photoBadge }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={active(href) ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
            active(href) ? "bg-charcoal text-ivory" : "text-earth hover:bg-sand/70"
          }`}
        >
          <Icon aria-hidden className="size-4" />
          <span className="flex-1">{label}</span>
          {((badge && pending > 0) || (photoBadge && pendingPhotos > 0)) && (
            <span className="rounded-full bg-gold px-2 py-0.5 text-[0.7rem] font-semibold text-white">
              {badge ? pending : pendingPhotos}
              <span className="sr-only"> pending</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-1 border-t border-sand pt-4">
      <Link href="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-earth hover:bg-sand/70">
        <ExternalLink aria-hidden className="size-4" /> View memorial
      </Link>
      <form action={signOut}>
        <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-earth hover:bg-sand/70">
          <LogOut aria-hidden className="size-4" /> Sign out
        </button>
      </form>
      {email && <p className="truncate px-3 pt-2 text-xs text-mist">{email}</p>}
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sand bg-paper px-5 lg:hidden">
        <p className="font-serif text-xl">Family dashboard</p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="relative grid size-11 place-items-center rounded-full hover:bg-sand/60"
        >
          <Menu aria-hidden className="size-5" />
          <span className="sr-only">Open dashboard menu</span>
          {pending + pendingPhotos > 0 && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-gold" />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 lg:hidden" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
            className="paper flex h-full w-72 flex-col p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <p className="font-serif text-xl">Family dashboard</p>
              <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-sand/60">
                <X aria-hidden className="size-5" />
                <span className="sr-only">Close menu</span>
              </button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      )}
      <aside className="paper sticky top-0 hidden h-dvh flex-col border-r border-sand p-5 lg:flex">
        <Link href="/admin" className="mb-8 block px-3">
          <span className="eyebrow text-[0.62rem]">Family dashboard</span>
          <span className="mt-1 block font-serif text-2xl leading-tight">A Life of Love and Legacy</span>
        </Link>
        {nav}
        {footer}
      </aside>
    </>
  );
}
