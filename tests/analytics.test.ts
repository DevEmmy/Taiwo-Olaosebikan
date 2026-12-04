import { describe, expect, it } from "vitest";
import { deviceOf, isAnalyticsEvent, referrerHost, visitorId } from "@/lib/analytics-server";

describe("analytics helpers", () => {
  it("classifies devices from the browser string", () => {
    expect(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148")).toBe("mobile");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-S918B) Mobile Safari/537.36")).toBe("mobile");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 13; SM-X700) Safari/537.36")).toBe("tablet");
    expect(deviceOf("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe("tablet");
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131")).toBe("desktop");
  });
  it("makes an anonymous visitor id that changes every day and never contains the IP", () => {
    const a = visitorId("102.89.1.1", "UA", "2026-12-04");
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toContain("102");
    expect(visitorId("102.89.1.1", "UA", "2026-12-04")).toBe(a);
    expect(visitorId("102.89.1.1", "UA", "2026-12-05")).not.toBe(a);
    expect(visitorId("102.89.1.2", "UA", "2026-12-04")).not.toBe(a);
  });
  it("keeps only the referring site's name and drops our own", () => {
    expect(referrerHost("https://www.google.com/search?q=olaosebikan", "taiwoolaosebikan.life")).toBe("google.com");
    expect(referrerHost("https://taiwoolaosebikan.life/gallery", "taiwoolaosebikan.life")).toBeNull();
    expect(referrerHost("https://www.taiwoolaosebikan.life/", "taiwoolaosebikan.life")).toBeNull();
    expect(referrerHost("not a url", null)).toBeNull();
  });
  it("only accepts known events", () => {
    expect(isAnalyticsEvent("page_view")).toBe(true);
    expect(isAnalyticsEvent("drop_table")).toBe(false);
    expect(isAnalyticsEvent(42)).toBe(false);
  });
});

import { sourceName } from "@/lib/analytics-events";
describe("source names", () => {
  it("gives friendly names", () => {
    expect(sourceName("qr")).toBe("QR code");
    expect(sourceName("l.facebook.com")).toBe("Facebook");
    expect(sourceName("google.com.ng")).toBe("Google");
    expect(sourceName("example.org")).toBe("example.org");
  });
});
