import { describe, expect, it } from "vitest";
import { orderForHomepage } from "@/lib/tribute-order";

const t = (id: string, relationship: string, createdAt: string, isFeatured = false) => ({ id, relationship, createdAt, isFeatured });

describe("orderForHomepage", () => {
  const list = [
    t("friend-new", "friend", "2026-12-03"),
    t("colleague-featured", "colleague", "2026-12-01", true),
    t("relative", "relative", "2026-12-02"),
    t("daughter", "daughter", "2026-11-30"),
    t("spouse", "spouse", "2026-11-29"),
    t("me", "son", "2026-12-01"),
    t("relative-featured", "relative", "2026-11-28", true),
  ];

  it("puts the pinned tribute first, then family before everyone else", () => {
    const ids = orderForHomepage(list, "me").map((x) => x.id);
    expect(ids[0]).toBe("me");
    // family (featured first, then spouse > children > relatives) before non-family
    expect(ids.slice(1, 5)).toEqual(["relative-featured", "spouse", "daughter", "relative"]);
    expect(ids.slice(5)).toEqual(["colleague-featured", "friend-new"]);
  });

  it("works with nothing pinned", () => {
    const ids = orderForHomepage(list, null).map((x) => x.id);
    expect(ids.slice(0, 2)).toEqual(["relative-featured", "spouse"]);
    expect(ids.indexOf("me")).toBeLessThan(ids.indexOf("colleague-featured"));
  });

  it("orders newest first within the same group", () => {
    const ids = orderForHomepage([t("a", "friend", "2026-01-01"), t("b", "friend", "2026-02-01")], null).map((x) => x.id);
    expect(ids).toEqual(["b", "a"]);
  });
});
