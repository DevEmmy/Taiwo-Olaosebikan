import { describe, expect, it } from "vitest";
import { NO_EDIT, clampPan, geometry, isEdited, rotate } from "@/lib/image-edit";

const photo = { width: 4000, height: 3000 };

describe("photo edits", () => {
  it("rotates in quarter turns both ways and resets framing", () => {
    expect(rotate(NO_EDIT, 1).rotation).toBe(90);
    expect(rotate(NO_EDIT, -1).rotation).toBe(270);
    expect(rotate(rotate(NO_EDIT, 1), 1).rotation).toBe(180);
    expect(rotate({ ...NO_EDIT, rotation: 270, panX: 0.2 }, 1)).toMatchObject({ rotation: 0, panX: 0 });
  });
  it("swaps width and height for sideways turns", () => {
    expect(geometry(photo, { ...NO_EDIT, rotation: 90 })).toMatchObject({ rotW: 3000, rotH: 4000 });
    expect(geometry(photo, { ...NO_EDIT, rotation: 180 })).toMatchObject({ rotW: 4000, rotH: 3000 });
  });
  it("crops by the zoom factor and keeps the crop inside the photo", () => {
    const g = geometry(photo, { ...NO_EDIT, zoom: 2, panX: 1, panY: -1 });
    expect(g).toMatchObject({ cropW: 2000, cropH: 1500, panX: 1000, panY: -750 });
    expect(clampPan(photo, { ...NO_EDIT, zoom: 2, panX: 1 }).panX).toBeCloseTo(0.25);
    expect(clampPan(photo, { ...NO_EDIT, zoom: 9, panX: 0 }).zoom).toBe(4);
    expect(clampPan(photo, { ...NO_EDIT, zoom: 1, panX: 0.4 }).panX).toBe(0);
  });
  it("knows when a photo has been adjusted", () => {
    expect(isEdited(NO_EDIT)).toBe(false);
    expect(isEdited({ ...NO_EDIT, zoom: 1.5 })).toBe(true);
  });
});
