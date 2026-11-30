#!/usr/bin/env node
// Merges a "shops and transport" research file into the destination JSON files without duplicating entries.
// Usage: node scripts/merge-research.mjs <file.json> [...]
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
  const ids = new Set([...(r.places ?? []).flatMap((p) => p.towns ?? []), ...Object.keys(r.transport ?? {})]);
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
    fs.writeFileSync(file, JSON.stringify(d, null, 2) + "\n");
  }
}
console.table(stats);
