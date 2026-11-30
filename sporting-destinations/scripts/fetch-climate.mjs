#!/usr/bin/env node
// Fetches 10 years of daily ERA5-based history from the Open-Meteo archive API for a destination's own
// coordinates and writes monthly averages into data/destinations/<id>.json (`climate`).
// Usage: node scripts/fetch-climate.mjs [id ...]   (no ids = every destination without climate data, then those missing sunny-day counts)
// Data: Open-Meteo (CC BY 4.0) — https://open-meteo.com/
import fs from "node:fs";
import path from "node:path";
const DIR = path.join(import.meta.dirname, "..", "data", "destinations");
const START = "2015-01-01", END = "2024-12-31";
const today = new Date().toISOString().slice(0, 10);
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

const ids = process.argv.slice(2);
const has = (f) => (JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")).climate ? 1 : 0);
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort((a, b) => has(a) - has(b));
for (const f of files) {
  const file = path.join(DIR, f);
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (ids.length ? !ids.includes(d.id) : d.climate?.monthly?.[0]?.sunnyDays != null) continue;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${d.lat}&longitude=${d.lon}&start_date=${START}&end_date=${END}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration,wind_speed_10m_mean,daylight_duration&timezone=auto`;
  let j = null;
  for (let attempt = 1; attempt <= 6 && !j; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (res.ok) j = await res.json();
      else {
        const body = await res.text();
        if (/Daily API request limit/.test(body)) { console.error("Open-Meteo daily limit reached — stop and try again tomorrow."); process.exit(2); }
        console.error(d.id, res.status, "retrying");
      }
    } catch (e) { console.error(d.id, e.cause?.code ?? e.message, "retrying"); }
    if (!j) await new Promise((r) => setTimeout(r, 65000));
  }
  if (!j) { console.error(d.id, "FAILED"); continue; }
  const day = j.daily;
  const acc = Array.from({ length: 12 }, () => ({ tmax: [], tmin: [], sun: [], wind: [], rain: {}, wet: {}, sunny: {} }));
  day.time.forEach((t, i) => {
    const m = +t.slice(5, 7) - 1, y = t.slice(0, 4), a = acc[m];
    if (day.temperature_2m_max[i] != null) a.tmax.push(day.temperature_2m_max[i]);
    if (day.temperature_2m_min[i] != null) a.tmin.push(day.temperature_2m_min[i]);
    if (day.sunshine_duration[i] != null) a.sun.push(day.sunshine_duration[i] / 3600);
    if (day.wind_speed_10m_mean[i] != null) a.wind.push(day.wind_speed_10m_mean[i]);
    const p = day.precipitation_sum[i] ?? 0;
    a.rain[y] = (a.rain[y] ?? 0) + p;
    a.wet[y] = (a.wet[y] ?? 0) + (p >= 1 ? 1 : 0);
    // A "sunny day" has sunshine for at least 60% of its daylight.
    const sun = day.sunshine_duration[i], light = day.daylight_duration[i];
    if (sun != null && light) a.sunny[y] = (a.sunny[y] ?? 0) + (sun >= 0.6 * light ? 1 : 0);
  });
  const fresh = JSON.parse(fs.readFileSync(file, "utf8")); // re-read: the file may have been edited while fetching
  fresh.climate = {
    monthly: acc.map((a, m) => ({
      month: m + 1,
      tempDayC: round(mean(a.tmax)), tempNightC: round(mean(a.tmin)),
      sunshineHoursPerDay: round(mean(a.sun)), rainfallMm: round(mean(Object.values(a.rain)), 0),
      rainyDays: round(mean(Object.values(a.wet))), windKmh: round(mean(a.wind)), sunnyDays: round(mean(Object.values(a.sunny))),
    })),
    period: "2015–2024",
    gridPoint: { lat: j.latitude, lon: j.longitude, elevationM: j.elevation },
    method: "Monthly means of daily values from the Open-Meteo Historical Weather API (ERA5 / ERA5-Land reanalysis) at the town's own coordinates. Modelled grid data (~9–11 km cells), not a weather-station record.",
    source: { url, label: "Open-Meteo Historical Weather API", verified: today, status: "verified" },
  };
  fs.writeFileSync(file, JSON.stringify(fresh, null, 2) + "\n");
  console.log(d.id, "ok", fresh.climate.monthly[0].tempDayC, fresh.climate.monthly[7].tempDayC);
  await new Promise((r) => setTimeout(r, 25000));
}
