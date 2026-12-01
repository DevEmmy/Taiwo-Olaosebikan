import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny fake of the Supabase service client that records writes.
const state = { inserts: [] as { table: string; row: Record<string, unknown> }[], recentAttempts: 0, uploads: [] as string[] };
function fakeClient() {
  return {
    from(table: string) {
      const q = {
        select: () => q,
        eq: () => q,
        gte: () => Promise.resolve({ count: state.recentAttempts, error: null }),
        insert: (row: Record<string, unknown>) => {
          state.inserts.push({ table, row });
          return Promise.resolve({ error: null });
        },
      };
      return q;
    },
    storage: {
      from: () => ({
        upload: (path: string) => {
          state.uploads.push(path);
          return Promise.resolve({ error: null });
        },
        remove: () => Promise.resolve({ error: null }),
      }),
    },
  };
}
vi.mock("@/lib/supabase/clients", () => ({ createServiceClient: () => fakeClient() }));

const { submitTribute } = await import("@/lib/submit-tribute");

function form(overrides: Record<string, string | File> = {}) {
  const fd = new FormData();
  const base: Record<string, string | File> = {
    contributorName: "Tunde Bello",
    relationship: "colleague",
    email: "tunde@example.com",
    title: "A generous mentor",
    message: "He taught me patience and how to listen before speaking.",
    location: "Ibadan",
    website: "",
    startedAt: String(Date.now() - 60_000),
    ...overrides,
  };
  Object.entries(base).forEach(([k, v]) => fd.set(k, v));
  return fd;
}

beforeEach(() => {
  state.inserts = [];
  state.uploads = [];
  state.recentAttempts = 0;
});

describe("submitTribute", () => {
  it("stores a valid tribute as pending and never featured", async () => {
    const r = await submitTribute(form(), "1.2.3.4");
    expect(r.ok).toBe(true);
    const t = state.inserts.find((i) => i.table === "tributes")!.row;
    expect(t.status).toBe("pending");
    expect(t.is_featured).toBe(false);
    expect(t.email_private).toBe("tunde@example.com");
  });
  it("silently drops honeypot submissions", async () => {
    const r = await submitTribute(form({ website: "http://spam" }), "1.2.3.4");
    expect(r.ok).toBe(true);
    expect(state.inserts).toHaveLength(0);
  });
  it("rejects forms submitted too quickly", async () => {
    const r = await submitTribute(form({ startedAt: String(Date.now()) }), "1.2.3.4");
    expect(r.ok).toBe(false);
    expect(state.inserts).toHaveLength(0);
  });
  it("rate limits repeated submissions", async () => {
    state.recentAttempts = 5;
    const r = await submitTribute(form(), "1.2.3.4");
    expect(r).toMatchObject({ ok: false, status: 429 });
    expect(state.inserts.find((i) => i.table === "tributes")).toBeUndefined();
  });
  it("returns field errors for invalid input", async () => {
    const r = await submitTribute(form({ relationship: "boss", message: "hi" }), "1.2.3.4");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fieldErrors ?? {})).toEqual(expect.arrayContaining(["relationship", "message"]));
  });
  it("rejects files that are not really images", async () => {
    const fake = new File(["<html>not an image</html>"], "photo.jpg", { type: "image/jpeg" });
    const r = await submitTribute(form({ photo: fake }), "1.2.3.4");
    expect(r).toMatchObject({ ok: false, status: 415 });
    expect(state.uploads).toHaveLength(0);
  });
  it("uploads a real image to a private, random path", async () => {
    const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], "me.jpg", { type: "image/jpeg" });
    const r = await submitTribute(form({ photo: jpeg }), "1.2.3.4");
    expect(r.ok).toBe(true);
    expect(state.uploads[0]).toMatch(/^submissions\/\d{4}-\d{2}\/[0-9a-f-]{36}\.jpg$/);
  });
});
