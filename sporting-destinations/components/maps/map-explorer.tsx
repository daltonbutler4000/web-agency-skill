"use client";

import { useMemo, useState } from "react";
import type { Destination } from "@/lib/types";
import { useStore, useMoney } from "@/lib/store";
import { useRanked } from "@/hooks/use-ranked";
import { cn } from "@/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Map, type MapPoint } from "./map";

const LAYERS = [
  { key: "destinations", label: "Destinations", color: "#173f2d", mark: "●" },
  { key: "beaches", label: "Beaches", color: "#d9a441", mark: "B" },
  { key: "climbs", label: "Famous cycling climbs", color: "#a8452e", mark: "▲" },
  { key: "bikeShops", label: "Cycling shops, hire & repair", color: "#257de0", mark: "S" },
  { key: "cafes", label: "Cycling cafés", color: "#8a5a2b", mark: "☕" },
  { key: "runShops", label: "Running & outdoor shops", color: "#e24d8b", mark: "R" },
  { key: "clubs", label: "Sports clubs & meeting points", color: "#6a4ce2", mark: "C" },
  { key: "gyms", label: "Gyms", color: "#52606d", mark: "G" },
  { key: "properties", label: "Properties I have saved", color: "#0f8a8a", mark: "€" },
] as const;
type LayerKey = (typeof LAYERS)[number]["key"];

const Pop = ({ title, lines, href, town }: { title: string; lines: (string | null | undefined | false)[]; href?: string | null; town: string }) => (
  <div className="min-w-40">
    <div className="text-sm font-semibold">{title}</div>
    <div className="text-xs text-muted-foreground">{town}</div>
    {lines.filter(Boolean).map((l, i) => <div key={i} className="mt-1 text-xs">{l}</div>)}
    {href && <a href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer" className="mt-1.5 inline-block text-xs">{href.startsWith("/") ? "Open profile →" : "Open link ↗"}</a>}
  </div>
);

export function MapExplorer({ destinations }: { destinations: Destination[] }) {
  const { state } = useStore();
  const money = useMoney();
  const { ranked } = useRanked(destinations);
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ destinations: true, beaches: true, climbs: true, bikeShops: true, cafes: true, runShops: true, clubs: true, gyms: false, properties: true });
  const [focus, setFocus] = useState("all");

  const layers = useMemo(() => {
    const out: Record<LayerKey, MapPoint[]> = { destinations: [], beaches: [], climbs: [], bikeShops: [], cafes: [], runShops: [], clubs: [], gyms: [], properties: [] };
    const L = Object.fromEntries(LAYERS.map((l) => [l.key, l])) as Record<LayerKey, (typeof LAYERS)[number]>;
    const add = (k: LayerKey, id: string, lat: number | null | undefined, lon: number | null | undefined, popup: React.ReactNode) => {
      if (lat == null || lon == null) return;
      out[k].push({ id: `${k}-${id}`, lat, lon, color: L[k].color, label: L[k].mark, popup });
    };
    for (const r of ranked) {
      const d = r.d, t = d.name;
      out.destinations.push({ id: `d-${d.id}`, lat: d.lat, lon: d.lon, color: L.destinations.color, label: r.overall.score == null ? "–" : String(r.overall.score), size: 30, popup: <Pop title={d.name} town={`${d.region} · ${d.country}`} lines={[`Overall ${r.overall.score ?? "–"}/100`]} href={`/destinations/${d.id}`} /> });
      (d.beaches ?? []).forEach((b, i) => add("beaches", `${d.id}-${i}`, b.lat, b.lon, <Pop title={b.name} town={t} lines={[b.sand.replace("-", " ") + " · " + b.origin, b.distanceKm != null && `${b.distanceKm} km from centre`]} />));
      (d.cycling?.climbs ?? []).forEach((c, i) => add("climbs", `${d.id}-${i}`, c.lat, c.lon, <Pop title={c.name} town={`near ${t}`} lines={[[c.distanceKm && `${c.distanceKm} km`, c.elevationGainM && `+${c.elevationGainM} m`, c.avgGradientPct && `${c.avgGradientPct}%`].filter(Boolean).join(" · ")]} href={c.source} />));
      [...(d.cycling?.places ?? []), ...(d.pois?.items ?? [])].forEach((p, i) => {
        const k: LayerKey | null = p.type === "cafe" ? "cafes" : p.type === "gym" ? "gyms" : p.type === "running-shop" || p.type === "outdoor-shop" ? "runShops" : ["shop", "repair", "rental"].includes(p.type) ? "bikeShops" : null;
        if (k) add(k, `${d.id}-${i}`, p.lat, p.lon, <Pop title={p.name} town={t} lines={[p.type, p.note]} href={p.url} />);
      });
      (d.running?.shops ?? []).forEach((p, i) => add("runShops", `${d.id}-r${i}`, p.lat, p.lon, <Pop title={p.name} town={t} lines={[p.note]} href={p.url} />));
      (d.running?.parkruns ?? []).forEach((p, i) => add("clubs", `${d.id}-p${i}`, p.lat, p.lon, <Pop title={p.name} town={t} lines={["parkrun", p.schedule]} href={p.url} />));
      [...(d.clubs ?? []), ...r.notes.clubs].forEach((c, i) => add("clubs", `${d.id}-${i}`, c.meetingPoint?.lat, c.meetingPoint?.lon, <Pop title={c.name} town={t} lines={[c.meetingPoint?.name, c.meetings, c.englishSpeaking === "confirmed" ? "English-speaking (confirmed)" : "Language unknown"]} href={c.website ?? c.strava ?? c.instagram} />));
      r.notes.properties.forEach((p) => add("properties", p.id, p.lat, p.lon, <Pop title={p.label} town={t} lines={[p.priceEur != null && money(p.priceEur), p.note]} href={p.url} />));
    }
    return out;
  }, [ranked, money]);

  const visible = LAYERS.flatMap((l) => (on[l.key] ? layers[l.key] : []));
  const focusD = destinations.find((d) => d.id === focus);
  // When a town is chosen, frame everything within roughly 60 km of it.
  const framed = focusD ? visible.filter((p) => Math.abs(p.lat - focusD.lat) < 0.55 && Math.abs(p.lon - focusD.lon) < 0.7) : layers.destinations;
  const savedNoCoords = Object.values(state.user).reduce((n, u) => n + u.properties.filter((p) => p.lat == null || p.lon == null).length, 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 pt-10 pb-6 md:pt-14">
        <div>
          <p className="eyebrow">Map</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Everything with a known location</h1>
        </div>
        <NativeSelect value={focus} onChange={(e) => setFocus(e.target.value)} aria-label="Zoom to destination">
          <NativeSelectOption value="all">Zoom: all destinations</NativeSelectOption>
          {destinations.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}
        </NativeSelect>
      </section>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="space-y-1.5">
          {LAYERS.map((l) => {
            const n = layers[l.key].length;
            return (
              <button key={l.key} onClick={() => setOn({ ...on, [l.key]: !on[l.key] })} aria-pressed={on[l.key]} className={cn("flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors", on[l.key] ? "border-[var(--hairline)] bg-card" : "border-transparent text-muted-foreground")}>
                <span className="grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: on[l.key] ? l.color : "var(--border)" }}>{l.mark}</span>
                <span className="flex-1">{l.label}</span>
                <span className="tnum text-xs text-muted-foreground">{n}</span>
              </button>
            );
          })}
          <p className="px-1 pt-3 text-[11px] leading-relaxed text-muted-foreground">
            Only places with confirmed coordinates are drawn, so the counts here are lower than the lists on each profile. Gyms and more shops appear after running <code>npm run data:pois</code>, which reads OpenStreetMap.
            {savedNoCoords > 0 && ` ${savedNoCoords} saved listing${savedNoCoords > 1 ? "s have" : " has"} no coordinates yet.`}
          </p>
        </div>
        <Map points={visible} fitKey={focus + ":" + framed.length} className="h-[72vh] w-full" key={focus} />
      </div>
    </div>
  );
}
