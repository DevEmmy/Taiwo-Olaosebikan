import Link from "next/link";
import type { MemorialProfile } from "@/lib/types";
import { formatLifeDates } from "@/lib/site";
import { NAV_LINKS, SHARE_PHOTOS, WRITE_TRIBUTE } from "./nav-links";
import { ShareButtons } from "./ShareButtons";

export function Footer({ profile }: { profile: MemorialProfile }) {
  return (
    <footer className="bg-charcoal text-ivory">
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-10 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="eyebrow text-gold">In loving memory</p>
            <p className="mt-4 font-serif text-4xl text-ivory sm:text-5xl">{profile.fullName}</p>
            <p className="mt-3 text-sm tracking-wide text-sand/80">
              {formatLifeDates(profile.dateOfBirth, profile.dateOfPassing)}
            </p>
            <p className="mt-8 font-serif text-2xl italic text-sand">“{profile.memorialTitle}”</p>
            <p className="mt-2 text-sand/80">{profile.tagline}</p>
          </div>
          <div className="grid gap-10 sm:grid-cols-2">
            <nav aria-label="Footer">
              <p className="eyebrow text-gold">Explore</p>
              <ul className="mt-5 space-y-3">
                {[...NAV_LINKS, SHARE_PHOTOS, WRITE_TRIBUTE].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sand/90 transition-colors hover:text-ivory">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <p className="eyebrow text-gold">Share this memorial</p>
              <p className="mt-5 text-sm leading-relaxed text-sand/80">
                Invite family and friends to remember him and add their own memories.
              </p>
              <ShareButtons name={profile.fullName} tone="dark" className="mt-5 [&_.btn]:w-full sm:[&_.btn]:w-auto" />
            </div>
          </div>
        </div>
        <div className="mt-20 flex flex-col gap-4 border-t border-ivory/15 pt-8 text-xs text-sand/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            A family memorial for {profile.fullName}. Tributes are reviewed by the family before they appear.
          </p>
          <Link href="/admin" className="hover:text-ivory">
            Family sign-in
          </Link>
        </div>
      </div>
    </footer>
  );
}
