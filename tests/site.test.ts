import { afterEach, describe, expect, it, vi } from "vitest";
import { formatLifeDates, getSiteUrl, whatsappInviteMessage, whatsappShareUrl } from "@/lib/site";

afterEach(() => vi.unstubAllEnvs());

describe("site URL", () => {
  it("prefers the explicit site URL, then Vercel's production URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://remember.example.com/");
    expect(getSiteUrl()).toBe("https://remember.example.com");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "memorial.vercel.app");
    expect(getSiteUrl()).toBe("https://memorial.vercel.app");
  });
});

describe("WhatsApp sharing", () => {
  it("builds the prefilled invitation with the given link", () => {
    const msg = whatsappInviteMessage("Olaosebikan Taiwo", "https://x.example/write-a-tribute");
    expect(msg).toContain("in loving memory of Olaosebikan Taiwo");
    expect(msg).toContain("You can leave your tribute here: https://x.example/write-a-tribute");
    expect(msg).toContain("Thank you for being part of his story.");
    const url = whatsappShareUrl(msg);
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe(msg);
  });
});

describe("dates", () => {
  it("formats life dates without timezone drift", () => {
    expect(formatLifeDates("1962-10-29", "2026-11-29")).toBe("29 October 1962 – 29 November 2026");
  });
});
