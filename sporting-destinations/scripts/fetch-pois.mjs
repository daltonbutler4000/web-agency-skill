#!/usr/bin/env node
// Reads cycling shops, sports shops, gyms and athletics tracks near each destination from OpenStreetMap
// (Overpass API) and writes them to `pois` in data/destinations/<id>.json, where the map and profile pick them up.
// Usage: node scripts/fetch-pois.mjs [id ...]      Data © OpenStreetMap contributors, ODbL.
import fs from "node:fs";
import path from "node:path";
const DIR = path.join(import.meta.dirname, "..", "data", "destinations");
const RADIUS_M = 6000;
const today = new Date().toISOString().slice(0, 10);
const ids = process.argv.slice(2);

const classify = (t) => {
  if (t.shop === "bicycle") return t["service:bicycle:rental"] === "yes" ? "rental" : "shop";
  if (t.amenity === "bicycle_rental" && t.name) return "rental";
  if (t.amenity === "bicycle_repair_station") return "repair";
  if (t.shop === "sports" && /run/i.test(`${t.name} ${t.sport ?? ""}`)) return "running-shop";
  if (t.leisure === "fitness_centre") return "gym";
  if (t.leisure === "track" && /athletics|running/.test(t.sport ?? "")) return "track";
  return null;
};

for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json"))) {
  const file = path.join(DIR, f);
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (ids.length ? !ids.includes(d.id) : d.pois) continue;
  const a = `(around:${RADIUS_M},${d.lat},${d.lon})`;
  const q = `[out:json][timeout:60];(nwr["shop"="bicycle"]${a};nwr["amenity"="bicycle_rental"]["name"]${a};nwr["shop"="sports"]${a};nwr["leisure"="fitness_centre"]${a};nwr["leisure"="track"]["sport"~"athletics|running"]${a};);out center tags;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "SportingDestinationExplorer/0.1 (personal research tool)" } });
  if (!res.ok) { console.error(d.id, "failed", res.status); continue; }
  const j = await res.json();
  const items = j.elements
    .map((e) => ({ e, type: classify(e.tags ?? {}) }))
    .filter((x) => x.type && (x.e.tags.name || x.type === "track"))
    .map(({ e, type }) => ({ name: e.tags.name ?? "Athletics track", type, note: null, lat: e.lat ?? e.center?.lat ?? null, lon: e.lon ?? e.center?.lon ?? null, url: e.tags.website ?? e.tags["contact:website"] ?? null, source: `https://www.openstreetmap.org/${e.type}/${e.id}` }));
  const fresh = JSON.parse(fs.readFileSync(file, "utf8"));
  fresh.pois = { fetched: today, source: "OpenStreetMap via Overpass API (ODbL)", radiusKm: RADIUS_M / 1000, items };
  fs.writeFileSync(file, JSON.stringify(fresh, null, 2) + "\n");
  console.log(d.id, items.length, "places");
  await new Promise((r) => setTimeout(r, 5000));
}
