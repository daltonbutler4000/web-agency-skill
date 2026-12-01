#!/usr/bin/env node
// Merges a "shops and transport" research file into the destination JSON files without duplicating entries.
// Usage: node scripts/merge-research.mjs <file.json> [...]
// Also accepts hiking/swimming files: { towns: { <id>: { hiking, swimming } }, clubs: [...], events: [...], beaches: [...] }.
// File shape: { places: [{ towns: [id], name, type, note, lat, lon, url, source }], transport: { <id>: {...} } }
import fs from "node:fs";
import path from "node:path";
const DIR = path.join(import.meta.dirname, "..", "data", "destinations");
const norm = (s) => (s ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const http = (u) => (typeof u === "string" && /^https?:\/\//.test(u) ? u : null);
const TYPES = ["shop", "repair", "rental", "cafe", "running-shop", "outdoor-shop"];
const stats = {};
for (const f of process.argv.slice(2)) {
  const r = JSON.parse(fs.readFileSync(f, "utf8"));
  const ids = new Set([...[...(r.places ?? []), ...(r.clubs ?? []), ...(r.events ?? []), ...(r.beaches ?? [])].flatMap((p) => p.towns ?? []), ...Object.keys(r.transport ?? {}), ...Object.keys(r.towns ?? {}), ...Object.keys(r.withinHour ?? {})]);
  for (const id of ids) {
    const file = path.join(DIR, id + ".json");
    if (!fs.existsSync(file)) { console.error("unknown destination", id); continue; }
    const d = JSON.parse(fs.readFileSync(file, "utf8"));
    const st = (stats[id] = { places: 0, transport: "-" });
    d.cycling ??= { overview: null, roadQuality: null, traffic: null, climbs: [], places: [], groupRides: [], events: [] };
    const known = new Set([...d.cycling.places, ...(d.running?.shops ?? [])].map((x) => norm(x.name)));
    for (const p of r.places ?? []) {
      if (!(p.towns ?? []).includes(id) || !p.name || known.has(norm(p.name))) continue;
      known.add(norm(p.name));
      d.cycling.places.push({ name: p.name, type: TYPES.includes(p.type) ? p.type : "shop", note: p.note ?? null, lat: p.lat ?? null, lon: p.lon ?? null, url: http(p.url), source: http(p.source) });
      st.places++;
    }
    const t = r.transport?.[id];
    if (t) {
      d.transport = { summary: t.summary ?? null, busHub: t.busHub ?? null, operators: (t.operators ?? []).filter((o) => o?.name).map((o) => ({ name: o.name, url: http(o.url) })), rail: t.rail ?? null, airportLink: t.airportLink ?? null, carFree: ["easy", "possible", "hard"].includes(t.carFree) ? t.carFree : null, sources: (t.sources ?? []).filter(http) };
      d.ratings ??= {};
      d.ratings.transport = typeof t.rating?.value === "number" ? { value: t.rating.value, rationale: t.rating.rationale ?? "" } : null;
      st.transport = d.ratings.transport?.value ?? "-";
    }
    const item = (x) => ({ name: x.name, distanceKm: x.distanceKm ?? null, note: x.note ?? null, url: http(x.url), source: http(x.source) });
    const hs = r.towns?.[id];
    d.ratings ??= {};
    const rate = (x) => (typeof x?.value === "number" ? { value: x.value, rationale: x.rationale ?? "" } : null);
    if (hs?.hiking) {
      d.hiking = { overview: hs.hiking.overview ?? null, routes: (hs.hiking.routes ?? []).filter((x) => x?.name).map((x) => ({ ...item(x), ascentM: x.ascentM ?? null })) };
      d.ratings.hiking = rate(hs.hiking.rating);
      st.hiking = d.ratings.hiking?.value ?? "-";
    }
    if (hs?.swimming) {
      const w = hs.swimming;
      d.swimming = { overview: w.overview ?? null, pools: (w.pools ?? []).filter((x) => x?.name).map((x) => ({ ...item(x), lengthM: x.lengthM ?? null })), openWater: (w.openWater ?? []).filter((x) => x?.name).map(item), seaTemp: w.seaTemp ? { winterC: w.seaTemp.winterC ?? null, summerC: w.seaTemp.summerC ?? null, source: http(w.seaTemp.source) } : null };
      d.ratings.swimming = rate(w.rating);
      st.swimming = d.ratings.swimming?.value ?? "-";
    }
    const wh = r.withinHour?.[id];
    if (wh) {
      const KINDS = ["mountain", "beach", "town", "city", "nature", "culture", "island"];
      d.withinHour = {
        summary: wh.summary ?? null, terrain: wh.terrain ?? null, highestPointM: typeof wh.highestPointM === "number" ? wh.highestPointM : null,
        highlights: (wh.highlights ?? []).filter((x) => x?.name).map((x) => ({ name: x.name, type: KINDS.includes(x.type) ? x.type : "nature", minutes: typeof x.minutes === "number" ? x.minutes : null, estimated: x.minutesSource !== "source", note: x.note ?? null, source: http(x.source) })),
        justBeyond: (wh.justBeyond ?? []).filter((x) => x?.name).map((x) => ({ name: x.name, minutes: typeof x.minutes === "number" ? x.minutes : null, note: x.note ?? null })),
        scores: Object.fromEntries(["mountains", "coast", "towns", "nature"].map((k) => [k, rate(wh.scores?.[k])])),
      };
      d.ratings.withinHour = rate(wh.rating);
      st.withinHour = d.ratings.withinHour?.value ?? "-";
    }
    d.clubs ??= [];
    for (const c of r.clubs ?? []) {
      if (!(c.towns ?? []).includes(id) || !c.name || d.clubs.some((x) => norm(x.name) === norm(c.name))) continue;
      d.clubs.push({ name: c.name, sport: c.sport ?? "other", community: c.community ?? "unknown", englishSpeaking: c.englishSpeaking === "confirmed" ? "confirmed" : "unknown", languages: c.languages ?? [], visitorsWelcome: c.visitorsWelcome ?? null, cost: c.cost ?? "unknown", meetings: c.meetings ?? null, meetingPoint: c.meetingPoint?.name ? { name: c.meetingPoint.name, lat: c.meetingPoint.lat ?? null, lon: c.meetingPoint.lon ?? null } : null, distancePace: c.distancePace ?? null, social: c.social ?? null, strava: http(c.strava), instagram: http(c.instagram), facebook: http(c.facebook), website: http(c.website), source: http(c.source), note: c.note ?? null });
      st.clubs = (st.clubs ?? 0) + 1;
    }
    d.otherEvents ??= [];
    const allEvents = [...(d.cycling?.events ?? []), ...(d.running?.events ?? []), ...d.otherEvents];
    for (const e of r.events ?? []) {
      if (!(e.towns ?? []).includes(id) || !e.name || allEvents.some((x) => norm(x.name) === norm(e.name))) continue;
      const ev = { name: e.name, month: e.month ?? null, note: [e.participants ? `${e.participants} participants` : null, e.note].filter(Boolean).join(". ") || null, url: http(e.url), source: http(e.source) };
      (e.sport === "trail" && d.running ? d.running.events : d.otherEvents).push(ev);
    }
    d.beaches ??= [];
    const SAND = ["white", "golden", "black-volcanic", "pebble", "rocky", "mixed"];
    for (const b of r.beaches ?? []) {
      if (!(b.towns ?? []).includes(id) || !b.name || d.beaches.some((x) => norm(x.name) === norm(b.name))) continue;
      d.beaches.push({ name: b.name, sand: SAND.includes(b.sand) ? b.sand : "unknown", origin: ["natural", "artificial"].includes(b.origin) ? b.origin : "unknown", distanceKm: b.distanceKm ?? null, lat: b.lat ?? null, lon: b.lon ?? null, note: b.note ?? null, source: http(b.source) });
      st.beaches = (st.beaches ?? 0) + 1;
    }
    fs.writeFileSync(file, JSON.stringify(d, null, 2) + "\n");
  }
}
console.table(stats);
