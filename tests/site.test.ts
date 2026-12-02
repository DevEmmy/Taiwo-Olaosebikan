import { afterEach, describe, expect, it, vi } from "vitest";
import { formatLifeDates, getSiteUrl, whatsappInviteMessage, whatsappShareUrl } from "@/lib/site";

afterEach(() => vi.unstubAllEnvs());

describe("site URL", () => {
  it("uses the configured site URL without a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://remember.example.com/");
    expect(getSiteUrl()).toBe("https://remember.example.com");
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
