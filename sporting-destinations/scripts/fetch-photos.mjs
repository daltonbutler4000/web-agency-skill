#!/usr/bin/env node
// Finds a lead photograph for each destination on Wikimedia Commons and records URL, author and licence.
//   node scripts/fetch-photos.mjs                 → every destination without a photo, via its Wikipedia lead image
//   node scripts/fetch-photos.mjs palma "File:Some picture.jpg"   → set a specific Commons file
//   node scripts/fetch-photos.mjs --search "Meloneras beach"     → list candidate Commons files
// Images are hot-linked from Wikimedia, never copied. Credit and licence are shown on every photo.
import fs from "node:fs";
import path from "node:path";
const DIR = path.join(import.meta.dirname, "..", "data", "destinations");
const UA = { "User-Agent": "SportingDestinationExplorer/0.1 (personal research tool)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (html) => (html ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, 80) || null;

async function api(host, params) {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let i = 0; i < 8; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(40000) });
      if (res.ok) return res.json();
    } catch {}
    await sleep(15000);
  }
  throw new Error("Wikimedia API unavailable: " + url);
}

async function fileInfo(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 20) {
    const j = await api("commons.wikimedia.org", { action: "query", titles: titles.slice(i, i + 20).join("|"), prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: "960", iiextmetadatafilter: "Artist|LicenseShortName" });
    const norm = Object.fromEntries((j.query.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of j.query.pages ?? []) {
      const ii = p.imageinfo?.[0];
      if (!ii) continue;
      const photo = { url: ii.url.split("?")[0], thumb: ii.thumburl.split("?")[0], width: ii.width, height: ii.height, credit: strip(ii.extmetadata?.Artist?.value), license: ii.extmetadata?.LicenseShortName?.value ?? null, sourceUrl: ii.descriptionurl };
      out[p.title] = photo;
      if (norm[p.title]) out[norm[p.title]] = photo;
    }
  }
  return out;
}

const args = process.argv.slice(2);
if (args[0] === "--search") {
  const j = await api("commons.wikimedia.org", { action: "query", generator: "search", gsrsearch: `${args[1]} filetype:bitmap`, gsrnamespace: "6", gsrlimit: args[2] ?? "8", prop: "imageinfo", iiprop: "url|size", iiurlwidth: "480" });
  for (const p of (j.query?.pages ?? []).sort((a, b) => a.index - b.index)) console.log(p.title, "|", p.imageinfo[0].width + "x" + p.imageinfo[0].height, "|", p.imageinfo[0].thumburl.split("?")[0]);
  process.exit(0);
}

const load = (id) => JSON.parse(fs.readFileSync(path.join(DIR, id + ".json"), "utf8"));
const save = (d) => fs.writeFileSync(path.join(DIR, d.id + ".json"), JSON.stringify(d, null, 2) + "\n");

if (args.length === 2) {
  const info = await fileInfo([args[1]]);
  const photo = Object.values(info)[0];
  if (!photo) throw new Error("File not found on Commons");
  const d = load(args[0]);
  d.photo = photo;
  save(d);
  console.log(d.id, "→", photo.sourceUrl);
  process.exit(0);
}

const todo = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => load(f.replace(".json", ""))).filter((d) => !d.photo);
const titles = todo.map((d) => d.wikipediaTitle ?? d.name);
const j = await api("en.wikipedia.org", { action: "query", redirects: "1", titles: titles.join("|"), prop: "pageimages", piprop: "name", pilimit: "50" });
const alias = {};
for (const n of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[n.from] = n.to;
const resolve = (t) => { let x = t; while (alias[x]) x = alias[x]; return x; };
const lead = Object.fromEntries((j.query.pages ?? []).filter((p) => p.pageimage).map((p) => [p.title, "File:" + p.pageimage]));
const info = await fileInfo([...new Set(Object.values(lead))]);
for (const d0 of todo) {
  const file = lead[resolve(d0.wikipediaTitle ?? d0.name)];
  const photo = file && (info[file] ?? info[file.replace(/_/g, " ")]);
  if (!photo) { console.log(d0.id, "— no lead image"); continue; }
  const d = load(d0.id);
  d.photo = photo;
  save(d);
  console.log(d.id, "→", file);
}
