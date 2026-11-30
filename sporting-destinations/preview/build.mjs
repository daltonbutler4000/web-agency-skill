#!/usr/bin/env node
// Builds a single-page, no-server copy of the app for hosting where Next.js cannot run (for example a Claude Artifact).
// Usage: node preview/build.mjs <outDir> [photosDir]   — photosDir holds <id>.jpg files to ship with the page.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { feature } from "topojson-client";

const root = path.join(import.meta.dirname, "..");
const out = path.resolve(process.argv[2] ?? path.join(root, "preview", "dist"));
const photos = process.argv[3] ? path.resolve(process.argv[3]) : null;
fs.mkdirSync(out, { recursive: true });
const shim = (f) => path.join(root, "preview", "shims", f);

await build({
  entryPoints: [path.join(root, "preview", "main.tsx")],
  bundle: true, minify: !process.env.DEBUG, format: "iife", target: "es2020", jsx: "automatic",
  outfile: path.join(out, "app.js"),
  tsconfig: path.join(root, "tsconfig.json"),
  alias: { "next/link": shim("link.tsx"), "next/navigation": shim("navigation.ts"), "next/dynamic": shim("dynamic.tsx") },
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".png": "dataurl" },
  // Tailwind is compiled separately below; the only CSS esbuild sees is Leaflet's.
  plugins: [{ name: "skip-globals", setup(b) { b.onLoad({ filter: /app[\\/]globals\.css$/ }, () => ({ contents: "", loader: "css" })); } }],
});
execFileSync("npx", ["@tailwindcss/cli", "-i", "app/globals.css", "-o", path.join(out, "tw.css"), "--minify"], { cwd: root, stdio: "inherit" });
fs.writeFileSync(path.join(out, "app.css"), fs.readFileSync(path.join(out, "tw.css"), "utf8") + "\n" + fs.readFileSync(path.join(out, "app.css"), "utf8"));
fs.rmSync(path.join(out, "tw.css"));

// Data: one array, one destination per line. Photos that were downloaded are served from beside the page.
const dir = path.join(root, "data", "destinations");
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
for (const d of all) {
  if (!d.photo) continue;
  const local = photos && fs.existsSync(path.join(photos, d.id + ".jpg"));
  if (local) { fs.mkdirSync(path.join(out, "photos"), { recursive: true }); fs.copyFileSync(path.join(photos, d.id + ".jpg"), path.join(out, "photos", d.id + ".jpg")); d.photo = { ...d.photo, url: `photos/${d.id}.jpg`, thumb: `photos/${d.id}.jpg` }; }
}
fs.writeFileSync(path.join(out, "destinations.json"), "[\n" + all.map((d) => JSON.stringify(d)).join(",\n") + "\n]\n");

// Land outline for the map (Natural Earth 1:50m via world-atlas), trimmed to the region and rounded.
const topo = JSON.parse(fs.readFileSync(path.join(root, "node_modules", "world-atlas", "land-50m.json"), "utf8"));
const land = feature(topo, topo.objects.land);
const box = { w: -25, e: 35, s: 22, n: 50 };
const polys = (land.features ?? [land]).flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]));
const keep = polys.filter((p) => p[0].some(([x, y]) => x > box.w && x < box.e && y > box.s && y < box.n)).map((p) => p.map((ring) => ring.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000])));
fs.writeFileSync(path.join(out, "land.json"), JSON.stringify({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: keep } }));

fs.writeFileSync(path.join(out, "index.html"), `<title>Sol &amp; Sport</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono&display=swap">
<link rel="stylesheet" href="app.css">
<style>
  :root { --font-geist-sans: "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; --font-geist-mono: "Geist Mono", ui-monospace, monospace; }
  .dark { color-scheme: dark; }
  body { background: var(--background); color: var(--foreground); font-family: var(--font-geist-sans); }
  #root { display: flex; min-height: 100vh; flex-direction: column; }
</style>
<div id="root"><p style="padding:48px 16px;color:var(--muted-foreground)">Loading destinations…</p></div>
<script src="app.js"></script>
`);
for (const f of fs.readdirSync(out)) if (fs.statSync(path.join(out, f)).isFile()) console.log(f.padEnd(20), Math.round(fs.statSync(path.join(out, f)).size / 1024) + " KB");
