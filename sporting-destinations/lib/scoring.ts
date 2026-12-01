import type { Destination, RatingKey } from "./types";

/** The ranking categories that the sliders control. */
export const CATEGORIES = [
  { key: "cycling", label: "Road cycling", short: "Cycling", basis: "subjective" },
  { key: "running", label: "Running", short: "Running", basis: "subjective" },
  { key: "hiking", label: "Hiking", short: "Hiking", basis: "subjective" },
  { key: "swimming", label: "Swimming", short: "Swimming", basis: "subjective" },
  { key: "community", label: "International sporting community", short: "Community", basis: "subjective" },
  { key: "winterSun", label: "Winter sunshine", short: "Winter sun", basis: "computed" },
  { key: "summerClimate", label: "Summer climate", short: "Summer", basis: "computed" },
  { key: "beaches", label: "Sandy beaches", short: "Beaches", basis: "computed" },
  { key: "propertyAffordability", label: "Property affordability", short: "Buy price", basis: "computed" },
  { key: "rentalAffordability", label: "Rental affordability", short: "Rent price", basis: "computed" },
  { key: "townLife", label: "Town and city life", short: "Town life", basis: "subjective" },
  { key: "cityReach", label: "City within reach", short: "City reach", basis: "computed" },
  { key: "withinHour", label: "Within an hour", short: "Within 1 h", basis: "subjective" },
  { key: "accessibility", label: "Accessibility", short: "Access", basis: "subjective" },
  { key: "transport", label: "Public transport", short: "Transport", basis: "subjective" },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];
export type Weights = Record<CategoryKey, number>;
export type Scores = Record<CategoryKey, number | null>;

export const categoryLabel = (k: CategoryKey) => CATEGORIES.find((c) => c.key === k)!.label;

const RATING_FOR: Partial<Record<CategoryKey, RatingKey>> = {
  cycling: "cycling",
  running: "running",
  community: "community",
  beaches: "beach",
  townLife: "townLife",
  accessibility: "accessibility",
  transport: "transport",
  hiking: "hiking",
  swimming: "swimming",
  withinHour: "withinHour",
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Winter sunshine (Dec–Feb): warm days, long sunshine, few wet days.
 * 10 ≈ 22 °C days, 8 h sun, no rain. 0 ≈ 10 °C days, 3 h sun, 12 wet days a month.
 */
export function winterSunScore(d: Destination): number | null {
  const m = d.climate?.monthly;
  if (!m || m.length !== 12) return null;
  const w = [m[11], m[0], m[1]];
  const temp = clamp01((avg(w.map((x) => x.tempDayC)) - 10) / 12);
  const sun = clamp01((avg(w.map((x) => x.sunshineHoursPerDay)) - 3) / 5);
  const dry = clamp01(1 - avg(w.map((x) => x.rainyDays)) / 12);
  return r1(10 * (0.5 * temp + 0.3 * sun + 0.2 * dry));
}

/**
 * Summer climate (Jun–Sep) judged for training comfort, not for sunbathing:
 * days above ~28 °C and nights above ~20 °C lose points.
 */
export function summerClimateScore(d: Destination): number | null {
  const m = d.climate?.monthly;
  if (!m || m.length !== 12) return null;
  const s = [m[5], m[6], m[7], m[8]];
  const heat = 1 - clamp01((avg(s.map((x) => x.tempDayC)) - 27) / 8);
  const nights = 1 - clamp01((avg(s.map((x) => x.tempNightC)) - 19) / 7);
  const sun = clamp01((avg(s.map((x) => x.sunshineHoursPerDay)) - 7) / 5);
  return r1(10 * (0.55 * heat + 0.25 * nights + 0.2 * sun));
}

/** 10 at ≤ €1,000/m², 0 at ≥ €6,000/m² (linear). */
export function propertyScore(d: Destination): number | null {
  const v = d.property?.pricePerSqmEur?.value;
  return v == null ? null : r1(10 * clamp01((6000 - v) / 5000));
}

/** 10 at ≤ €6/m²/month, 0 at ≥ €20/m²/month (linear). */
export function rentalScore(d: Destination): number | null {
  const v = d.property?.rentPerSqmEur?.value;
  return v == null ? null : r1(10 * clamp01((20 - v) / 14));
}

const SAND_VALUE: Record<string, number> = { white: 10, golden: 9, mixed: 6, unknown: 6, "black-volcanic": 4, pebble: 3, rocky: 2 };

/**
 * Beach quality calculated from the listed beaches, for someone who wants white or golden sand:
 * each beach is worth its sand type (white 10 … rocky 2), minus 0.5 if artificial, scaled down with distance
 * (full value within 3 km, half at 15 km or more; unknown distance counts as 8 km).
 * The score is 70% the best beach and 30% the average of the best three. Needs at least two listed beaches.
 */
export function beachScore(d: Destination): number | null {
  const list = d.beaches ?? [];
  if (list.length < 2) return null;
  const values = list
    .map((b) => {
      const dist = b.distanceKm ?? 8;
      const near = dist <= 3 ? 1 : dist >= 15 ? 0.5 : 1 - ((dist - 3) / 12) * 0.5;
      return Math.max(0, (SAND_VALUE[b.sand] ?? 6) - (b.origin === "artificial" ? 0.5 : 0)) * near;
    })
    .sort((a, b) => b - a);
  const top3 = values.slice(0, 3);
  return r1(0.7 * values[0] + 0.3 * avg(top3));
}

/**
 * "City within reach": the town's own town-life rating, or the nearby city's rating discounted by travel time,
 * whichever is higher. The city counts in full within 15 minutes, half at an hour and a fifth at two hours.
 */
export function cityReachScore(d: Destination, own: number | null, cityLife: number | null): number | null {
  const c = d.nearCity;
  if (!c || cityLife == null) return own;
  const m = c.minutes;
  const f = m <= 15 ? 1 : m <= 60 ? 1 - ((m - 15) / 45) * 0.5 : Math.max(0.2, 0.5 - ((m - 60) / 60) * 0.3);
  return r1(Math.max(own ?? 0, cityLife * f));
}

export type MyRatings = Partial<Record<RatingKey, number>>;

/** Category scores, 0–10, or null when there is no data. My own ratings override editorial ones. */
export function getScores(d: Destination, mine?: MyRatings, cityLifeById?: Record<string, number | null>): Scores {
  const rated = (k: CategoryKey) => {
    const rk = RATING_FOR[k]!;
    const own = mine?.[rk];
    if (own != null) return own;
    return d.ratings?.[rk]?.value ?? null;
  };
  return {
    cycling: rated("cycling"),
    running: rated("running"),
    community: rated("community"),
    winterSun: winterSunScore(d),
    summerClimate: summerClimateScore(d),
    // Calculated from the beach list where there is one; otherwise the editorial rating. My own rating wins over both.
    beaches: mine?.beach ?? beachScore(d) ?? rated("beaches"),
    propertyAffordability: propertyScore(d),
    rentalAffordability: rentalScore(d),
    townLife: rated("townLife"),
    cityReach: cityReachScore(d, rated("townLife"), d.nearCity ? ((d.nearCity.id ? cityLifeById?.[d.nearCity.id] : null) ?? d.nearCity.cityLife) : null),
    accessibility: rated("accessibility"),
    transport: rated("transport"),
    hiking: rated("hiking"),
    swimming: rated("swimming"),
    withinHour: rated("withinHour"),
  };
}

const meanOf = (a: (number | null)[]) => {
  const v = a.filter((x): x is number => x != null);
  return v.length ? r1(avg(v)) : null;
};

/** The two combined scores shown on cards. */
export const weatherScore = (s: Scores) =>
  s.winterSun == null || s.summerClimate == null ? meanOf([s.winterSun, s.summerClimate]) : r1(0.6 * s.winterSun + 0.4 * s.summerClimate);
export const affordabilityScore = (s: Scores) => meanOf([s.propertyAffordability, s.rentalAffordability]);

export interface Overall {
  /** 0–100, or null if nothing weighted has data. */
  score: number | null;
  /** Share of the total slider weight that had data behind it (0–1). */
  coverage: number;
  missing: CategoryKey[];
}

/**
 * Weighted mean over the categories that have data. A missing category is left out and the remaining
 * weights are re-normalised, so "unknown" is never treated as a low score.
 */
export function overallScore(s: Scores, w: Weights): Overall {
  let sum = 0, used = 0, total = 0;
  const missing: CategoryKey[] = [];
  for (const { key } of CATEGORIES) {
    const weight = w[key] ?? 0;
    if (weight <= 0) continue;
    total += weight;
    const v = s[key];
    if (v == null) missing.push(key);
    else { sum += v * weight; used += weight; }
  }
  return { score: used ? Math.round((sum / used) * 10) : null, coverage: total ? used / total : 0, missing };
}

export interface Explanation {
  drivers: { key: CategoryKey; score: number; share: number }[];
  beatsBenchmark: { key: CategoryKey; delta: number }[];
  trailsBenchmark: { key: CategoryKey; delta: number }[];
  missing: CategoryKey[];
  text: string;
}

/** Plain-language reasons for a destination's rank under the current weights. */
export function explain(d: Destination, s: Scores, w: Weights, bench: Scores | null, benchName = "Palma"): Explanation {
  const o = overallScore(s, w);
  const contrib = CATEGORIES.filter((c) => (w[c.key] ?? 0) > 0 && s[c.key] != null).map((c) => ({ key: c.key, score: s[c.key]!, pts: s[c.key]! * w[c.key] }));
  const total = contrib.reduce((a, c) => a + c.pts, 0) || 1;
  const drivers = contrib.filter((c) => c.score >= 6.5).sort((a, b) => b.pts - a.pts).slice(0, 3).map((c) => ({ key: c.key, score: c.score, share: c.pts / total }));
  const deltas = bench
    ? CATEGORIES.filter((c) => (w[c.key] ?? 0) > 0 && s[c.key] != null && bench[c.key] != null).map((c) => ({ key: c.key, delta: r1(s[c.key]! - bench[c.key]!), weighted: (s[c.key]! - bench[c.key]!) * w[c.key] }))
    : [];
  const beats = deltas.filter((x) => x.delta >= 1).sort((a, b) => b.weighted - a.weighted).slice(0, 3);
  const trails = deltas.filter((x) => x.delta <= -1).sort((a, b) => a.weighted - b.weighted).slice(0, 3);
  const names = (keys: CategoryKey[]) => keys.map((k) => categoryLabel(k).toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1");
  const parts: string[] = [];
  if (drivers.length) parts.push(`Scores well on ${names(drivers.map((x) => x.key))}, which you weight heavily.`);
  else if (o.score != null) parts.push("No stand-out strength in the categories you weight most.");
  if (!d.benchmark && bench) {
    if (beats.length) parts.push(`Ahead of ${benchName} on ${names(beats.map((x) => x.key))}.`);
    if (trails.length) parts.push(`Behind ${benchName} on ${names(trails.map((x) => x.key))}.`);
  }
  if (o.missing.length) parts.push(`No data yet for ${names(o.missing)} — left out of the score, not counted against it.`);
  return { drivers, beatsBenchmark: beats, trailsBenchmark: trails, missing: o.missing, text: parts.join(" ") };
}

export interface Profile {
  id: string;
  name: string;
  description?: string;
  weights: Weights;
  builtin?: boolean;
}

const W = (cycling: number, running: number, community: number, winterSun: number, summerClimate: number, beaches: number, propertyAffordability: number, rentalAffordability: number, townLife: number, accessibility: number, transport: number, hiking: number, swimming: number, cityReach: number, withinHour: number): Weights => ({
  cycling, running, community, winterSun, summerClimate, beaches, propertyAffordability, rentalAffordability, townLife, accessibility, transport, hiking, swimming, cityReach, withinHour,
});

export const PRESETS: Profile[] = [
  { id: "relocation", name: "Permanent relocation", description: "Year-round living: community, town life and purchase price matter most.", builtin: true, weights: W(8, 7, 9, 7, 7, 6, 9, 4, 9, 7, 6, 5, 5, 6, 7) },
  { id: "winter", name: "Winter escape", description: "A few months from November to March: warmth, riding and a fair rent.", builtin: true, weights: W(8, 6, 7, 10, 0, 5, 0, 8, 6, 7, 5, 4, 3, 4, 5) },
  { id: "holiday", name: "Sporting holiday", description: "A week or two of riding and running with people to join.", builtin: true, weights: W(10, 8, 9, 6, 4, 6, 0, 3, 5, 8, 3, 5, 5, 2, 6) },
];

/** Club counts shown on cards. Only researched (sourced) clubs count; my own additions are shown separately. */
export function clubCounts(d: Destination) {
  const clubs = d.clubs ?? [];
  const runCycle = clubs.filter((c) => ["running", "cycling", "triathlon", "trail", "multi"].includes(c.sport));
  const international = clubs.filter((c) => c.englishSpeaking === "confirmed" || c.community === "international");
  return { total: clubs.length, runCycle: runCycle.length, international: international.length, english: clubs.filter((c) => c.englishSpeaking === "confirmed").length, online: (d.communities ?? []).length };
}

/** Sports businesses found for a town, grouped the way the cards show them. */
export function placeCounts(d: Destination) {
  const places = [...(d.cycling?.places ?? []), ...(d.pois?.items ?? [])];
  const n = (types: string[]) => places.filter((p) => types.includes(p.type)).length;
  return { shops: n(["shop", "repair", "running-shop", "outdoor-shop"]) + (d.running?.shops.length ?? 0), cafes: n(["cafe"]), rentals: n(["rental"]) };
}

const DAYS_IN_MONTH = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Yearly sunshine: sunny days where the data has them, and total hours. Null without climate data. */
export function sunshinePerYear(d: Destination): { sunnyDays: number | null; hours: number; dryDays: number } | null {
  const m = d.climate?.monthly;
  if (!m || m.length !== 12) return null;
  const hours = Math.round(m.reduce((s, x, i) => s + x.sunshineHoursPerDay * DAYS_IN_MONTH[i], 0));
  const sunnyDays = m.every((x) => x.sunnyDays != null) ? Math.round(m.reduce((s, x) => s + x.sunnyDays!, 0)) : null;
  // Days with under 1 mm of rain. Rainfall is modelled far more reliably than sunshine, which reads high.
  const dryDays = Math.round(365 - m.reduce((s, x) => s + x.rainyDays, 0));
  return { sunnyDays, hours, dryDays };
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
