import { beforeEach, describe, expect, it, vi } from "vitest";

const state = {
  inserts: [] as { table: string; rows: unknown }[],
  recentAttempts: 0,
  uploads: [] as string[],
  removed: [] as string[],
  failInsert: false,
};
function fakeClient() {
  return {
    from(table: string) {
      const q = {
        select: () => q,
        eq: () => q,
        gte: () => Promise.resolve({ count: state.recentAttempts, error: null }),
        insert: (rows: unknown) => {
          state.inserts.push({ table, rows });
          const fail = state.failInsert && table === "photo_submissions";
          return Promise.resolve({ error: fail ? { message: "boom" } : null });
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
        remove: (paths: string[]) => {
          state.removed.push(...paths);
          return Promise.resolve({ error: null });
        },
      }),
    },
  };
}
vi.mock("@/lib/supabase/clients", () => ({ createServiceClient: () => fakeClient(), createPublicClient: () => null }));

const { submitPhotos } = await import("@/lib/submit-photos");

const jpeg = (name = "a.jpg") => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9])], name, { type: "image/jpeg" });

function form(photos: { title?: string; date?: string; file?: File }[], overrides: Record<string, string> = {}) {
  const fd = new FormData();
  const base: Record<string, string> = {
    contributorName: "Bisi Taiwo",
    relationship: "relative",
    email: "",
    website: "",
    startedAt: String(Date.now() - 60_000),
    ...overrides,
  };
  Object.entries(base).forEach(([k, v]) => fd.set(k, v));
  photos.forEach((p, i) => {
    fd.set(`photo-${i}`, p.file ?? jpeg());
    fd.set(`title-${i}`, p.title ?? "");
    if (p.date) fd.set(`date-${i}`, p.date);
    fd.set(`width-${i}`, "1200");
    fd.set(`height-${i}`, "1600");
  });
  return fd;
}

const photoRows = () =>
  (state.inserts.find((i) => i.table === "photo_submissions")?.rows ?? []) as Record<string, unknown>[];

beforeEach(() => {
  Object.assign(state, { inserts: [], recentAttempts: 0, uploads: [], removed: [], failInsert: false });
});

describe("submitPhotos", () => {
  it("stores every photograph as pending, with its own title, in one batch", async () => {
    const r = await submitPhotos(form([{ title: "At the reunion", date: "1998" }, { title: "Sunday service" }]), "1.1.1.1");
    expect(r.ok).toBe(true);
    const rows = photoRows();
    expect(rows).toHaveLength(2);
    expect(rows.every((x) => x.status === "pending")).toBe(true);
    expect(rows.map((x) => x.title)).toEqual(["At the reunion", "Sunday service"]);
    expect(rows[0].image_date).toBe("1998");
    expect(rows[1].image_date).toBeNull();
    expect(rows[0].batch_id).toBe(rows[1].batch_id);
    expect(rows[0].width).toBe(1200);
    expect(state.uploads.every((p) => /^photos\/\d{4}-\d{2}\/[0-9a-f-]{36}\.jpg$/.test(p))).toBe(true);
  });
  it("requires a title for each photograph", async () => {
    const r = await submitPhotos(form([{ title: "Fine" }, { title: "  " }]), "1.1.1.1");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fieldErrors).toHaveProperty("title-1");
    expect(state.uploads).toHaveLength(0);
  });
  it("requires at least one photograph and the contributor's details", async () => {
    const r = await submitPhotos(form([], { contributorName: "", relationship: "" }), "1.1.1.1");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fieldErrors ?? {})).toEqual(expect.arrayContaining(["photos", "contributorName", "relationship"]));
  });
  it("rejects disguised non-image files before storing anything", async () => {
    const fake = new File(["<svg/>"], "x.jpg", { type: "image/jpeg" });
    const r = await submitPhotos(form([{ title: "ok" }, { title: "bad", file: fake }]), "1.1.1.1");
    expect(r).toMatchObject({ ok: false, status: 415 });
    expect(state.uploads).toHaveLength(0);
  });
  it("drops honeypot submissions and applies the rate limit", async () => {
    expect((await submitPhotos(form([{ title: "x" }], { website: "spam" }), "1.1.1.1")).ok).toBe(true);
    expect(state.inserts).toHaveLength(0);
    state.recentAttempts = 5;
    expect(await submitPhotos(form([{ title: "x" }]), "1.1.1.1")).toMatchObject({ ok: false, status: 429 });
  });
  it("cleans up uploaded files if the database insert fails", async () => {
    state.failInsert = true;
    const r = await submitPhotos(form([{ title: "a" }, { title: "b" }]), "1.1.1.1");
    expect(r.ok).toBe(false);
    expect(state.removed.sort()).toEqual([...state.uploads].sort());
  });
});
