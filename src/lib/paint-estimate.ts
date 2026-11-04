// Paint quantity estimate — plain arithmetic, no AI. The AI advisor only
// explains these numbers and suggests products; it never changes them.
// Coverage figures are typical industry estimates; actual coverage depends on
// brand, surface and application, so the UI always says "anumaanit".

export const SURFACES = {
  interior_wall: "Andar ki deewar (Interior wall)",
  exterior_wall: "Bahar ki deewar (Exterior wall)",
  ceiling: "Sirf chhat (Ceiling only)",
  wood: "Lakdi — darwaze, furniture (Wood)",
  metal: "Loha — grill, gate (Metal)",
} as const;
export type Surface = keyof typeof SURFACES;

export const PAINT_TYPES = {
  interior_emulsion: "Interior Emulsion",
  exterior_emulsion: "Exterior Emulsion",
  distemper: "Distemper",
  enamel: "Enamel Paint",
  wood_polish: "Wood Polish / PU",
} as const;
export type PaintType = keyof typeof PAINT_TYPES;

export const CONDITIONS = {
  new: "Nayi surface (pehli baar paint)",
  repaint: "Purani paint, achhi halat mein",
  damaged: "Purani paint, daraar / seelan / jhadti paint",
} as const;
export type Condition = keyof typeof CONDITIONS;

/** Square feet one litre covers in one coat (typical estimate). */
export const COVERAGE_SQFT_PER_LITRE: Record<PaintType, number> = {
  interior_emulsion: 120,
  exterior_emulsion: 90,
  distemper: 100,
  enamel: 130,
  wood_polish: 90,
};
export const PRIMER_COVERAGE_SQFT_PER_LITRE = 100;
export const DOOR_SQFT = 21; // 3 ft x 7 ft
export const WINDOW_SQFT = 12; // 4 ft x 3 ft
export const WASTAGE = 0.1;

export type EstimateInput = {
  surface: Surface;
  paintType: PaintType;
  condition: Condition;
  lengthFt: number;
  widthFt: number;
  heightFt: number;
  doors: number;
  windows: number;
  includeCeiling: boolean;
  /** When set (> 0) this area is used instead of room dimensions — e.g. doors, grills. */
  customAreaSqFt: number;
  coats: number;
};

export type Estimate = {
  areaSqFt: number;
  coats: number;
  coveragePerLitre: number;
  paintLitres: number;
  primerLitres: number;
  needsPutty: boolean;
  packs: string[];
};

const clamp = (n: number, min: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min);
const roundUpHalf = (n: number) => Math.ceil(n * 2) / 2;

export function paintableArea(i: EstimateInput): number {
  if (i.customAreaSqFt > 0) return Math.round(i.customAreaSqFt);
  const floor = i.lengthFt * i.widthFt;
  if (i.surface === "ceiling") return Math.round(floor);
  const walls = 2 * (i.lengthFt + i.widthFt) * i.heightFt - i.doors * DOOR_SQFT - i.windows * WINDOW_SQFT;
  return Math.max(0, Math.round(walls + (i.includeCeiling ? floor : 0)));
}

/** Splits litres into common pack sizes (20 / 10 / 4 / 1 L). */
export function suggestPacks(litres: number): string[] {
  let left = Math.ceil(litres);
  const out: string[] = [];
  for (const size of [20, 10, 4]) {
    const n = Math.floor(left / size);
    if (n) out.push(`${n} x ${size} L`);
    left -= n * size;
  }
  if (left >= 3) out.push("1 x 4 L");
  else if (left > 0) out.push(`${left} x 1 L`);
  return out;
}

export function sanitizeEstimateInput(raw: Partial<Record<keyof EstimateInput, unknown>>): EstimateInput {
  const surface = (Object.keys(SURFACES) as Surface[]).includes(raw.surface as Surface) ? (raw.surface as Surface) : "interior_wall";
  const paintType = (Object.keys(PAINT_TYPES) as PaintType[]).includes(raw.paintType as PaintType) ? (raw.paintType as PaintType) : "interior_emulsion";
  const condition = (Object.keys(CONDITIONS) as Condition[]).includes(raw.condition as Condition) ? (raw.condition as Condition) : "repaint";
  return {
    surface,
    paintType,
    condition,
    lengthFt: clamp(Number(raw.lengthFt), 0, 200),
    widthFt: clamp(Number(raw.widthFt), 0, 200),
    heightFt: clamp(Number(raw.heightFt), 0, 60),
    doors: Math.round(clamp(Number(raw.doors), 0, 20)),
    windows: Math.round(clamp(Number(raw.windows), 0, 40)),
    includeCeiling: raw.includeCeiling === true,
    customAreaSqFt: clamp(Number(raw.customAreaSqFt), 0, 50000),
    coats: Math.round(clamp(Number(raw.coats) || 2, 1, 3)),
  };
}

export function estimatePaint(i: EstimateInput): Estimate {
  const areaSqFt = paintableArea(i);
  const coveragePerLitre = COVERAGE_SQFT_PER_LITRE[i.paintType];
  const paintLitres = areaSqFt > 0 ? roundUpHalf(((areaSqFt * i.coats) / coveragePerLitre) * (1 + WASTAGE)) : 0;
  const needsPrimer = i.condition !== "repaint";
  const primerLitres = needsPrimer && areaSqFt > 0 ? roundUpHalf((areaSqFt / PRIMER_COVERAGE_SQFT_PER_LITRE) * (1 + WASTAGE)) : 0;
  const needsPutty = i.condition !== "repaint" && (i.surface === "interior_wall" || i.surface === "ceiling");
  return { areaSqFt, coats: i.coats, coveragePerLitre, paintLitres, primerLitres, needsPutty, packs: suggestPacks(paintLitres) };
}
