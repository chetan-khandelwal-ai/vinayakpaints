import { describe, expect, it } from "vitest";
import { estimatePaint, sanitizeEstimateInput, suggestPacks } from "@/lib/paint-estimate";

const room = sanitizeEstimateInput({
  surface: "interior_wall",
  paintType: "interior_emulsion",
  condition: "repaint",
  lengthFt: 12,
  widthFt: 10,
  heightFt: 10,
  doors: 1,
  windows: 2,
  includeCeiling: false,
  customAreaSqFt: 0,
  coats: 2,
});

describe("Paint estimate", () => {
  it("12x10 room, 10 ft high, 1 door, 2 windows = 395 sq ft of wall", () => {
    expect(estimatePaint(room).areaSqFt).toBe(395);
  });
  it("2 coats of interior emulsion with 10% wastage = 7.5 L", () => {
    expect(estimatePaint(room).paintLitres).toBe(7.5);
  });
  it("repainting a good wall needs no primer", () => {
    expect(estimatePaint(room).primerLitres).toBe(0);
  });
  it("a new wall needs primer (4.5 L here) and putty", () => {
    const e = estimatePaint({ ...room, condition: "new" });
    expect(e.primerLitres).toBe(4.5);
    expect(e.needsPutty).toBe(true);
  });
  it("adding the ceiling adds length x width (120 sq ft)", () => {
    expect(estimatePaint({ ...room, includeCeiling: true }).areaSqFt).toBe(515);
  });
  it("a custom area (e.g. a gate) replaces room dimensions", () => {
    expect(estimatePaint({ ...room, surface: "metal", paintType: "enamel", customAreaSqFt: 130 }).areaSqFt).toBe(130);
  });
  it("splits 7.5 L into a 4 L pack and a second 4 L pack", () => {
    expect(suggestPacks(7.5)).toEqual(["1 x 4 L", "1 x 4 L"]);
  });
  it("splits 23 L into 20 L + 3 x 1 L... rounded to a 4 L pack", () => {
    expect(suggestPacks(23)).toEqual(["1 x 20 L", "1 x 4 L"]);
  });
  it("caps silly inputs (coats max 3)", () => {
    expect(sanitizeEstimateInput({ coats: 9 }).coats).toBe(3);
  });
});
