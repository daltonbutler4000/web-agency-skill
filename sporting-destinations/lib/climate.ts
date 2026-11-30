"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Climate, Destination, MonthClimate } from "./types";

// Fallback for destinations whose JSON file has no `climate` yet (scripts/fetch-climate.mjs not run for them).
// The browser asks Open-Meteo for the same 10-year history, aggregates it the same way, and caches the result.

const KEY = "sde:climate:v1";
const START = "2015-01-01", END = "2024-12-31";
type Cache = Record<string, Climate>;

let cache: Cache = {};
let loaded = false;
const pending = new Set<string>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const EMPTY: Cache = {};

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

interface Daily { time: string[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[]; precipitation_sum: (number | null)[]; sunshine_duration: (number | null)[]; wind_speed_10m_mean: (number | null)[]; daylight_duration?: (number | null)[] }

export function aggregate(day: Daily): MonthClimate[] {
  const acc = Array.from({ length: 12 }, () => ({ tmax: [] as number[], tmin: [] as number[], sun: [] as number[], wind: [] as number[], rain: {} as Record<string, number>, wet: {} as Record<string, number>, sunny: {} as Record<string, number> }));
  day.time.forEach((t, i) => {
    const a = acc[+t.slice(5, 7) - 1], y = t.slice(0, 4);
    const push = (list: number[], v: number | null, f = 1) => { if (v != null) list.push(v * f); };
    push(a.tmax, day.temperature_2m_max[i]);
    push(a.tmin, day.temperature_2m_min[i]);
    push(a.sun, day.sunshine_duration[i], 1 / 3600);
    push(a.wind, day.wind_speed_10m_mean[i]);
    const p = day.precipitation_sum[i] ?? 0;
    a.rain[y] = (a.rain[y] ?? 0) + p;
    a.wet[y] = (a.wet[y] ?? 0) + (p >= 1 ? 1 : 0);
    const sun = day.sunshine_duration[i], light = day.daylight_duration?.[i];
    if (sun != null && light) a.sunny[y] = (a.sunny[y] ?? 0) + (sun >= 0.6 * light ? 1 : 0);
  });
  return acc.map((a, m) => ({ month: m + 1, tempDayC: round(mean(a.tmax)), tempNightC: round(mean(a.tmin)), sunshineHoursPerDay: round(mean(a.sun)), rainfallMm: round(mean(Object.values(a.rain)), 0), rainyDays: round(mean(Object.values(a.wet))), windKmh: round(mean(a.wind)), ...(Object.keys(a.sunny).length ? { sunnyDays: round(mean(Object.values(a.sunny))) } : {}) }));
}

async function fetchOne(d: Destination) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${d.lat}&longitude=${d.lon}&start_date=${START}&end_date=${END}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration,wind_speed_10m_mean,daylight_duration&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  const j = await res.json();
  const climate: Climate = {
    monthly: aggregate(j.daily),
    period: "2015–2024",
    gridPoint: { lat: j.latitude, lon: j.longitude, elevationM: j.elevation },
    method: "Monthly means of daily values from the Open-Meteo Historical Weather API (ERA5 reanalysis) at the town's own coordinates, fetched live by this browser and cached. Modelled grid data, not a weather-station record.",
    source: { url, label: "Open-Meteo Historical Weather API (live)", verified: new Date().toISOString().slice(0, 10), status: "verified" },
  };
  cache = { ...cache, [d.id]: climate };
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
}

/** False on the hosted preview, whose sandbox blocks requests to other sites. */
export const liveClimateAvailable = () => typeof window === "undefined" || !(window as { __SDE_STATIC__?: boolean }).__SDE_STATIC__;

let running = false;
const queue: Destination[] = [];
async function drain() {
  if (running) return;
  running = true;
  while (queue.length) {
    const d = queue.shift()!;
    try { await fetchOne(d); } catch { failed.add(d.id); }
    pending.delete(d.id);
    emit();
    await new Promise((r) => setTimeout(r, 1200)); // stay well inside Open-Meteo's free rate limit
  }
  running = false;
}

/** Returns the destinations with any missing climate filled from the browser cache, fetching what is absent. */
export function useWithClimate(destinations: Destination[]): Destination[] {
  const live = useSyncExternalStore(subscribe, () => cache, () => EMPTY);
  useEffect(() => {
    if (!loaded) {
      loaded = true;
      try { cache = JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch {}
      emit();
    }
    if (!liveClimateAvailable()) return;
    for (const d of destinations) {
      if (d.climate || cache[d.id] || pending.has(d.id) || failed.has(d.id)) continue;
      pending.add(d.id);
      queue.push(d);
    }
    drain();
  }, [destinations]);
  return useMemo(() => destinations.map((d) => (d.climate || !live[d.id] ? d : { ...d, climate: live[d.id] })), [destinations, live]);
}
