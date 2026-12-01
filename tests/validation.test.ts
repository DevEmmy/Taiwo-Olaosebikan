import { describe, expect, it } from "vitest";
import { cleanText, detectImageType, looksLikeSpam, profileSchema, tributeSchema } from "@/lib/validation";
import { defaultProfile } from "@/content/defaults";

const valid = {
  contributorName: "  Adaeze Okafor ",
  relationship: "friend",
  email: "",
  title: "",
  message: "He always made time for everyone who came to the door.",
  location: "",
};

describe("tributeSchema", () => {
  it("accepts a minimal tribute and normalises optional fields to null", () => {
    const r = tributeSchema.parse(valid);
    expect(r.contributorName).toBe("Adaeze Okafor");
    expect(r.email).toBeNull();
    expect(r.title).toBeNull();
    expect(r.location).toBeNull();
  });
  it("requires name, relationship and message", () => {
    const r = tributeSchema.safeParse({ ...valid, contributorName: " ", relationship: "", message: "short" });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["contributorName", "relationship", "message"]));
  });
  it("rejects unknown relationships and bad emails", () => {
    expect(tributeSchema.safeParse({ ...valid, relationship: "stranger" }).success).toBe(false);
    expect(tributeSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(tributeSchema.parse({ ...valid, email: " Me@Example.COM " }).email).toBe("me@example.com");
  });
  it("enforces the maximum message length", () => {
    expect(tributeSchema.safeParse({ ...valid, message: "a".repeat(8001) }).success).toBe(false);
  });
  it("keeps HTML as plain text (rendering escapes it)", () => {
    const r = tributeSchema.parse({ ...valid, message: "<script>alert(1)</script> he was kind to all" });
    expect(r.message).toContain("<script>");
  });
});

describe("cleanText", () => {
  it("strips control characters and collapses blank lines", () => {
    expect(cleanText(" a\u0000b\r\n\n\n\nc ")).toBe("ab\n\nc");
  });
});

describe("spam and file checks", () => {
  it("flags link-stuffed messages", () => {
    expect(looksLikeSpam("visit http://a http://b http://c http://d")).toBe(true);
    expect(looksLikeSpam("see https://example.com for the photos")).toBe(false);
  });
  it("detects real image signatures only", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectImageType(new TextEncoder().encode("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("profileSchema", () => {
  it("accepts the default profile and rejects passing before birth", () => {
    const { biography, heroImage, heroImageAlt, welcomeImage, welcomeImageAlt, updatedAt, ...text } = defaultProfile;
    void biography; void heroImage; void heroImageAlt; void welcomeImage; void welcomeImageAlt; void updatedAt;
    expect(profileSchema.safeParse(text).success).toBe(true);
    expect(profileSchema.safeParse({ ...text, dateOfPassing: "1960-01-01" }).success).toBe(false);
  });
});
