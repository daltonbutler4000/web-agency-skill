"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft, Bus, Check, ExternalLink, Minus, Plane, Plus } from "lucide-react";
import type { Beach, Destination, NamedItem, Place, Range } from "@/lib/types";
import { beachScore, CATEGORIES, MONTHS } from "@/lib/scoring";
import { liveClimateAvailable, useWithClimate } from "@/lib/climate";
import { BENCHMARK_ID, MAX_COMPARE, useMoney, useStore } from "@/lib/store";
import { useRanked } from "@/hooks/use-ranked";
import { cn } from "@/lib/utils";
import { ClimateChart, Legend, type Series } from "@/components/charts";
import { AddClubButton, ClubCard } from "@/components/clubs";
import { DestinationPhoto } from "@/components/destination-photo";
import { Map, type MapPoint } from "@/components/maps/map";
import { ResearchPanel, StatusButtons } from "@/components/research-panel";
import { Delta, ScoreBar, ScoreRing } from "@/components/score";
import { SourceLink, StatusBadge } from "@/components/source-badge";
import { CurrencyToggle } from "@/components/site-header";

const SECTIONS = [["overview", "Overview"], ["cycling", "Cycling"], ["running", "Running"], ["hiking", "Hiking & swimming"], ["hour", "Within an hour"], ["community", "Community"], ["climate", "Climate"], ["beaches", "Beaches"], ["affordability", "Affordability"], ["town", "Town life"], ["research", "My research"]] as const;
const SAND: Record<Beach["sand"], { label: string; swatch: string }> = {
  white: { label: "White sand", swatch: "#f3ead7" }, golden: { label: "Golden sand", swatch: "#dcae5f" }, "black-volcanic": { label: "Black volcanic sand", swatch: "#3a3632" },
  pebble: { label: "Pebble", swatch: "#a9a59c" }, rocky: { label: "Rocky", swatch: "#7c6f62" }, mixed: { label: "Mixed / dark sand", swatch: "#b79c79" }, unknown: { label: "Sand type not confirmed", swatch: "transparent" },
};

function Section({ id, title, kicker, children, aside }: { id: string; title: string; kicker?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 border-t border-[var(--hairline)] py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          {kicker && <p className="eyebrow mb-1.5">{kicker}</p>}
          <h2 className="text-2xl font-semibold">{title}</h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-4 text-xs text-muted-foreground"><StatusBadge status="missing" /> {children}</p>;
}

function Prose({ label, text }: { label?: string; text?: string | null }) {
  if (!text) return null;
  return <p className="max-w-3xl text-sm leading-relaxed">{label && <span className="font-medium">{label} </span>}{text}</p>;
}

function Sub({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 flex items-baseline gap-2 text-sm font-semibold">{title}{count != null && <span className="tnum text-xs font-normal text-muted-foreground">{count}</span>}</h3>
      {children}
    </div>
  );
}

function ItemList({ items, verified, empty }: { items: (NamedItem | Place)[]; verified?: string; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-[var(--hairline)] rounded-xl border border-[var(--hairline)] bg-card">
      {items.map((x, i) => {
        const it = x as NamedItem & Place;
        const meta = [it.schedule, it.month, it.distances, it.distanceKm ? `${it.distanceKm} km` : null].filter(Boolean).join(" · ");
        return (
          <li key={i} className="px-3.5 py-2.5 text-sm">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="font-medium underline decoration-dotted underline-offset-2">{it.name}</a> : <span className="font-medium">{it.name}</span>}
              {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
              <SourceLink url={it.source} verified={verified} className="ml-auto" />
            </div>
            {it.note && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{it.note}</p>}
          </li>
        );
      })}
    </ul>
  );
}

function RatingNote({ value, rationale, mine }: { value?: number | null; rationale?: string; mine?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted px-3.5 py-2.5 text-xs leading-relaxed">
      <StatusBadge status={value == null ? "missing" : "subjective"} />
      {value == null ? <span className="text-muted-foreground">Not rated — too little evidence. Left out of the score rather than counted against it.</span> : <span><span className="tnum font-semibold">{value}/10</span> editorial rating. {rationale}</span>}
      {mine != null && <span className="tnum rounded-full bg-card px-2 py-0.5 font-medium">My rating: {mine}/10</span>}
    </div>
  );
}

export function Profile({ destination, others }: { destination: Destination; others: Destination[] }) {
  const base = useMemo(() => [destination, ...others], [destination, others]);
  const all = useWithClimate(base);
  const { ranked, benchmark } = useRanked(all);
  const { state, notes, setNotes, toggleCompare, slotOf, compareIds } = useStore();
  const money = useMoney();
  const r = ranked.find((x) => x.d.id === destination.id)!;
  const d = r.d;
  const n = notes(d.id);
  const isBench = d.id === BENCHMARK_ID;
  const slot = slotOf(d.id);
  const v = d.researched;
  const cyc = d.cycling, run = d.running, prop = d.property, town = d.townLife;
  const m = d.climate?.monthly[state.month];
  const bm = benchmark?.d.climate?.monthly[state.month];
  const series: Series[] = [
    ...(isBench || !benchmark ? [] : [{ id: benchmark.d.id, name: benchmark.d.name, color: "var(--series-0)", monthly: benchmark.d.climate?.monthly }]),
    { id: d.id, name: d.name, color: isBench ? "var(--series-0)" : "var(--series-1)", monthly: d.climate?.monthly },
  ];
  const clubs = [...(d.clubs ?? []), ...n.clubs];
  const confirmed = clubs.filter((c) => c.englishSpeaking === "confirmed");
  const unknownLang = clubs.filter((c) => c.englishSpeaking !== "confirmed");
  const places = cyc?.places ?? [];
  const byType = (t: Place["type"][]) => [...places, ...(d.pois?.items ?? [])].filter((p) => t.includes(p.type));

  const points: MapPoint[] = [
    { id: "town", lat: d.lat, lon: d.lon, color: "#173f2d", label: "●", size: 26, popup: <b>{d.name}</b> },
    ...(d.beaches ?? []).filter((b) => b.lat != null && b.lon != null).map((b, i) => ({ id: `b${i}`, lat: b.lat!, lon: b.lon!, color: "#d9a441", label: "B", popup: <div><b>{b.name}</b><br />{SAND[b.sand].label}</div> })),
    ...(cyc?.climbs ?? []).filter((c) => c.lat != null && c.lon != null).map((c, i) => ({ id: `c${i}`, lat: c.lat!, lon: c.lon!, color: "#a8452e", label: "▲", popup: <div><b>{c.name}</b><br />{[c.distanceKm && `${c.distanceKm} km`, c.elevationGainM && `+${c.elevationGainM} m`].filter(Boolean).join(" · ")}</div> })),
    ...clubs.filter((c) => c.meetingPoint?.lat != null && c.meetingPoint?.lon != null).map((c, i) => ({ id: `m${i}`, lat: c.meetingPoint!.lat!, lon: c.meetingPoint!.lon!, color: "#6a4ce2", label: "C", popup: <div><b>{c.name}</b><br />{c.meetingPoint!.name}{c.meetings ? <><br />{c.meetings}</> : null}</div> })),
  ];

  const fig = (label: string, f?: { value: number; period: string | null; status: "verified" | "estimate"; note: string | null; source: string | null } | null, digits = 0, suffix = "", benchValue?: number | null) => (
    <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      {f ? (
        <>
          <p className="tnum mt-1 text-3xl font-semibold tracking-tight">{money(f.value, { digits })}<span className="text-sm font-normal text-muted-foreground">{suffix}</span></p>
          {!isBench && benchValue != null && <p className="tnum mt-0.5 text-xs text-muted-foreground">{f.value < benchValue ? `${Math.round((1 - f.value / benchValue) * 100)}% below Palma` : f.value > benchValue ? `${Math.round((f.value / benchValue - 1) * 100)}% above Palma` : "Same as Palma"}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2"><StatusBadge status={f.status} />{f.period && <span className="text-[11px] text-muted-foreground">{f.period}</span>}<SourceLink url={f.source} verified={v} /></div>
          {f.note && <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{f.note}</p>}
        </>
      ) : (
        <div className="mt-2"><StatusBadge status="missing" /></div>
      )}
    </div>
  );
  const rangeRow = (label: string, x?: Range | null) => (
    <tr className="border-t border-[var(--hairline)]">
      <th className="py-2.5 pr-3 text-left font-normal">{label}</th>
      <td className="tnum py-2.5 pr-3 font-medium whitespace-nowrap">{x ? `${money(x.low)} – ${money(x.high)}` : "—"}</td>
      <td className="py-2.5"><StatusBadge status={x ? x.status : "missing"} />{x?.note && <span className="ml-2 text-[11px] text-muted-foreground">{x.note}</span>}</td>
    </tr>
  );

  return (
    <div>
      <div className="relative">
        <DestinationPhoto photo={d.photo} name={d.name} large className="h-[46vh] min-h-80 w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30" />
        <div className="absolute inset-x-0 top-0 mx-auto max-w-[1400px] px-4 pt-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs text-white backdrop-blur hover:bg-black/60"><ArrowLeft className="size-3.5" /> All destinations</Link>
        </div>
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] items-end justify-between gap-6 px-4 pb-7 sm:px-6">
          <div className="text-white">
            <p className="text-xs tracking-[0.14em] text-white/75 uppercase">{d.region} · {d.country}{isBench ? " · Benchmark" : ""}</p>
            <h1 className="mt-1 text-5xl leading-none font-semibold sm:text-6xl">{d.name}</h1>
          </div>
          <div className="flex items-center gap-3 text-right text-white">
            <div className="hidden text-xs leading-tight text-white/80 sm:block">{r.rank ? <>Ranked <span className="font-semibold text-white">#{r.rank}</span> of {ranked.length}</> : "Not ranked yet"}<br />under “{state.profiles.find((p) => p.id === state.activeProfileId)?.name}”</div>
            <ScoreRing value={r.overall.score} onPhoto size={72} />
          </div>
        </div>
      </div>

      <nav className="sticky top-14 z-30 border-b border-[var(--hairline)] bg-background/90 backdrop-blur" aria-label="Sections">
        <div className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 py-2 text-sm sm:px-6">
          {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`} className="rounded-full px-3 py-1 whitespace-nowrap text-muted-foreground hover:bg-secondary hover:text-foreground">{label}</a>)}
        </div>
      </nav>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <section id="overview" className="grid scroll-mt-32 gap-10 py-10 lg:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5">
            {d.summary ? <p className="max-w-2xl text-lg leading-relaxed">{d.summary}</p> : <Empty>No summary written yet.</Empty>}
            <div className="flex flex-wrap items-center gap-2">
              <StatusButtons id={d.id} />
              <button
                onClick={() => toggleCompare(d.id)}
                disabled={isBench || (compareIds.length >= MAX_COMPARE && slot == null)}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium disabled:opacity-60", slot != null && !isBench ? "border-transparent text-white" : "bg-card text-muted-foreground hover:text-foreground")}
                style={slot != null && !isBench ? { background: `var(--series-${slot})` } : undefined}
              >
                {isBench ? "Always in comparison" : slot != null ? <><Check className="size-3.5" /> In comparison</> : <><Plus className="size-3.5" /> Compare with Palma</>}
              </button>
              {n.visited && <span className="rounded-full bg-secondary px-3 py-1.5 text-xs">Visited{n.visitedWhen ? ` · ${n.visitedWhen}` : ""}</span>}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 pt-2 sm:grid-cols-4">
              <div><dt className="text-xs text-muted-foreground">{MONTHS[state.month]} daytime</dt><dd className="tnum text-2xl font-semibold">{m ? `${m.tempDayC.toFixed(0)}°C` : "—"}</dd>{!isBench && m && bm && <Delta value={m.tempDayC - bm.tempDayC} unit="°" />}</div>
              <div><dt className="text-xs text-muted-foreground">To buy, per m²</dt><dd className="tnum text-2xl font-semibold">{money(prop?.pricePerSqmEur?.value)}</dd>{prop?.pricePerSqmEur && <StatusBadge status={prop.pricePerSqmEur.status} />}</div>
              <div><dt className="text-xs text-muted-foreground">Clubs and groups</dt><dd className="tnum text-2xl font-semibold">{r.counts.total}</dd><span className="text-[11px] text-muted-foreground">{r.counts.english} English confirmed</span></div>
              <div><dt className="text-xs text-muted-foreground">Population</dt><dd className="tnum text-2xl font-semibold">{d.population ? d.population.value.toLocaleString("en-GB") : "—"}</dd>{d.population ? <SourceLink url={d.population.source} /> : <StatusBadge status="missing" />}</div>
            </dl>
            <div className="rounded-2xl bg-secondary p-5">
              <p className="eyebrow mb-1.5">Why it ranks where it does</p>
              <p className="text-sm leading-relaxed">{r.why.text || "Not enough data to rank yet."}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">Score built from {Math.round(r.overall.coverage * 100)}% of your weighted categories; the rest have no data and are left out.</p>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
            <p className="eyebrow mb-4">Scores {isBench ? "" : "· tick marks Palma"}</p>
            <div className="space-y-3">
              {CATEGORIES.map((c) => <ScoreBar key={c.key} label={`${c.label}${c.basis === "computed" ? "" : " *"}`} value={r.scores[c.key]} benchmark={isBench ? null : benchmark?.scores[c.key]} />)}
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">* subjective editorial rating (or my own, where I have set one). The others are calculated from climate and price data.</p>
          </div>
        </section>

        <Section id="cycling" title="Cycling" kicker="Road riding">
          <div className="space-y-8">
            <div className="space-y-3">
              <RatingNote value={d.ratings?.cycling?.value} rationale={d.ratings?.cycling?.rationale} mine={n.myRatings.cycling} />
              <Prose text={cyc?.overview} />
              <Prose label="Road quality:" text={cyc?.roadQuality} />
              <Prose label="Traffic:" text={cyc?.traffic} />
            </div>
            <Sub title="Famous climbs" count={cyc?.climbs.length ?? 0}>
              {cyc?.climbs.length ? (
                <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-card">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="text-xs text-muted-foreground"><tr>{["Climb", "Length", "Gain", "Avg", "Summit", "From town", "Source"].map((h, i) => <th key={h} className={cn("px-3 py-2.5 font-medium", i === 0 || i === 6 ? "text-left" : "text-right")}>{h}</th>)}</tr></thead>
                    <tbody>
                      {cyc.climbs.map((c, i) => (
                        <tr key={i} className="border-t border-[var(--hairline)] align-top">
                          <td className="px-3 py-2.5"><span className="font-medium">{c.name}</span>{c.note && <p className="mt-0.5 max-w-md text-xs leading-relaxed text-muted-foreground">{c.note}</p>}</td>
                          <td className="tnum px-3 py-2.5 text-right">{c.distanceKm != null ? `${c.distanceKm} km` : "—"}</td>
                          <td className="tnum px-3 py-2.5 text-right">{c.elevationGainM != null ? `${c.elevationGainM.toLocaleString("en-GB")} m` : "—"}</td>
                          <td className="tnum px-3 py-2.5 text-right">{c.avgGradientPct != null ? `${c.avgGradientPct}%` : "—"}</td>
                          <td className="tnum px-3 py-2.5 text-right">{c.summitM != null ? `${c.summitM.toLocaleString("en-GB")} m` : "—"}</td>
                          <td className="tnum px-3 py-2.5 text-right">{c.distanceFromTownKm != null ? <span title="Approximate — an estimate, not from the source">~{c.distanceFromTownKm} km</span> : "—"}</td>
                          <td className="px-3 py-2.5"><SourceLink url={c.source} verified={v} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <Empty>No climbs researched for this town yet.</Empty>}
            </Sub>
            <div className="grid gap-6 lg:grid-cols-2">
              <Sub title="Cycling shops, hire and repair" count={byType(["shop", "rental", "repair"]).length}>
                <ItemList items={byType(["shop", "rental", "repair"]).map((p) => ({ ...p, schedule: p.type === "shop" ? "Shop" : p.type === "rental" ? "Hire (often also a shop)" : "Repair" }))} verified={v} empty="No cycling shops, hire or repair businesses sourced yet." />
                <p className="mt-2 text-[11px] text-muted-foreground">Found through web search, so small local shops can be missing. Many hire businesses also sell and repair.</p>
              </Sub>
              <Sub title="Cycling cafés" count={byType(["cafe"]).length}><ItemList items={byType(["cafe"])} verified={v} empty="No cycling cafés sourced yet." /></Sub>
              <Sub title="Regular group rides" count={cyc?.groupRides.length ?? 0}><ItemList items={cyc?.groupRides ?? []} verified={v} empty="No regular group rides with a published schedule found." /></Sub>
              <Sub title="Cycling events" count={cyc?.events.length ?? 0}><ItemList items={cyc?.events ?? []} verified={v} empty="No cycling events sourced yet." /></Sub>
            </div>
            <p className="text-xs text-muted-foreground">Cycling clubs are listed under <a href="#community" className="underline">Community</a>.</p>
          </div>
        </Section>

        <Section id="running" title="Running" kicker="Roads, promenades and trails">
          <div className="space-y-8">
            <div className="space-y-3">
              <RatingNote value={d.ratings?.running?.value} rationale={d.ratings?.running?.rationale} mine={n.myRatings.running} />
              <Prose text={run?.overview} />
              <Prose label="Trail running:" text={run?.trail} />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Sub title="parkrun" count={run?.parkruns.length ?? 0}><ItemList items={run?.parkruns ?? []} verified={v} empty={d.country === "Italy" ? "No parkrun event found here." : `parkrun does not currently operate in ${d.country}.`} /></Sub>
              <Sub title="Coastal running routes" count={run?.coastalRoutes.length ?? 0}><ItemList items={run?.coastalRoutes ?? []} verified={v} empty="No coastal routes sourced yet." /></Sub>
              <Sub title="Running shops" count={(run?.shops.length ?? 0) + byType(["running-shop"]).length}><ItemList items={[...(run?.shops ?? []), ...byType(["running-shop"])]} verified={v} empty="No running shops sourced yet." /></Sub>
              <Sub title="Athletics tracks" count={(run?.tracks.length ?? 0) + byType(["track"]).length}><ItemList items={[...(run?.tracks ?? []), ...byType(["track"])]} verified={v} empty="No athletics tracks sourced yet." /></Sub>
              <Sub title="Running events" count={run?.events.length ?? 0}><ItemList items={run?.events ?? []} verified={v} empty="No running events sourced yet." /></Sub>
              <Sub title="Trail, hiking and outdoor shops" count={byType(["outdoor-shop"]).length}><ItemList items={byType(["outdoor-shop"])} verified={v} empty="No specialist outdoor shops sourced yet." /></Sub>
              <Sub title="Triathlon and swimming events" count={d.otherEvents?.length ?? 0}><ItemList items={d.otherEvents ?? []} verified={v} empty="No triathlon or open-water events sourced yet." /></Sub>
            </div>
          </div>
        </Section>

        <Section id="hiking" title="Hiking and swimming" kicker="Trails, pools and open water">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Hiking</h3>
              <RatingNote value={d.ratings?.hiking?.value} rationale={d.ratings?.hiking?.rationale} mine={n.myRatings.hiking} />
              <Prose text={d.hiking?.overview} />
              <Sub title="Trails and day hikes" count={d.hiking?.routes.length ?? 0}>
                <ItemList items={(d.hiking?.routes ?? []).map((x) => ({ ...x, distances: [x.distanceKm ? `${x.distanceKm} km` : null, x.ascentM ? `+${x.ascentM} m` : null].filter(Boolean).join(" · ") || null, distanceKm: null }))} verified={v} empty="No hiking routes sourced yet." />
              </Sub>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Swimming</h3>
              <RatingNote value={d.ratings?.swimming?.value} rationale={d.ratings?.swimming?.rationale} mine={n.myRatings.swimming} />
              <Prose text={d.swimming?.overview} />
              {d.swimming?.seaTemp && (d.swimming.seaTemp.winterC != null || d.swimming.seaTemp.summerC != null) && (
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm"><span className="font-medium">Sea temperature:</span> {d.swimming.seaTemp.winterC != null ? `about ${d.swimming.seaTemp.winterC}°C in winter` : ""}{d.swimming.seaTemp.winterC != null && d.swimming.seaTemp.summerC != null ? ", " : ""}{d.swimming.seaTemp.summerC != null ? `${d.swimming.seaTemp.summerC}°C in summer` : ""} <SourceLink url={d.swimming.seaTemp.source} verified={v} /></p>
              )}
              <Sub title="Pools" count={d.swimming?.pools.length ?? 0}>
                <ItemList items={(d.swimming?.pools ?? []).map((x) => ({ ...x, distances: x.lengthM ? `${x.lengthM} m` : null }))} verified={v} empty="No pools sourced yet." />
              </Sub>
              <Sub title="Open-water swimming" count={d.swimming?.openWater.length ?? 0}>
                <ItemList items={d.swimming?.openWater ?? []} verified={v} empty="No open-water spots sourced yet." />
              </Sub>
            </div>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">Hiking and swimming clubs are listed under <a href="#community" className="underline">Community</a>.</p>
        </Section>

        <Section id="hour" title="Within an hour" kicker="What you can reach by car">
          {d.withinHour ? (
            <div className="space-y-6">
              <RatingNote value={d.ratings?.withinHour?.value} rationale={d.ratings?.withinHour?.rationale} mine={n.myRatings.withinHour} />
              <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
                <div className="space-y-4">
                  <Prose text={d.withinHour.summary} />
                  <Prose label="Terrain:" text={d.withinHour.terrain} />
                  <div className="space-y-2.5 rounded-2xl border border-[var(--hairline)] bg-card p-5">
                    {(["mountains", "coast", "towns", "nature"] as const).map((k) => {
                      const x = d.withinHour!.scores[k];
                      const pb = benchmark?.d.withinHour?.scores[k]?.value;
                      return (
                        <div key={k}>
                          <ScoreBar label={{ mountains: "Mountains and climbs", coast: "Coast and beaches", towns: "Towns and a city", nature: "Nature and variety" }[k]} value={x?.value ?? null} benchmark={isBench ? null : pb} />
                          {x?.rationale && <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{x.rationale}</p>}
                        </div>
                      );
                    })}
                  </div>
                  {d.withinHour.justBeyond.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold">Just beyond the hour</h3>
                      <ul className="space-y-1 text-sm">
                        {d.withinHour.justBeyond.map((x, i) => <li key={i}><span className="font-medium">{x.name}</span>{x.minutes != null && <span className="tnum text-muted-foreground"> · about {x.minutes} min</span>}{x.note && <span className="text-muted-foreground"> · {x.note}</span>}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-card">
                  <table className="w-full min-w-[480px] text-sm">
                    <thead className="text-xs text-muted-foreground"><tr><th className="px-3 py-2.5 text-left font-medium">Place</th><th className="px-3 py-2.5 text-left font-medium">Kind</th><th className="px-3 py-2.5 text-right font-medium">Drive</th></tr></thead>
                    <tbody>
                      {[...d.withinHour.highlights].sort((a, b) => (a.minutes ?? 999) - (b.minutes ?? 999)).map((x, i) => (
                        <tr key={i} className="border-t border-[var(--hairline)] align-top">
                          <td className="px-3 py-2.5">{x.source ? <a href={x.source} target="_blank" rel="noreferrer" className="font-medium underline decoration-dotted underline-offset-2">{x.name}</a> : <span className="font-medium">{x.name}</span>}{x.note && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{x.note}</p>}</td>
                          <td className="px-3 py-2.5 text-xs capitalize text-muted-foreground">{x.type}</td>
                          <td className="tnum px-3 py-2.5 text-right whitespace-nowrap">{x.minutes != null ? `${x.estimated ? "~" : ""}${x.minutes} min` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">Drive times marked ~ are estimates, not from a route planner. The scores are judgements against Palma, where the whole island is within about an hour.</p>
            </div>
          ) : <Empty>What lies within an hour of this town has not been researched yet.</Empty>}
        </Section>

        <Section id="community" title="Sporting community" kicker="Clubs, crews and groups" aside={<AddClubButton destinationId={d.id} />}>
          <div className="space-y-8">
            <RatingNote value={d.ratings?.community?.value} rationale={d.ratings?.community?.rationale} mine={n.myRatings.community} />
            {(d.sceneSummary || d.signals?.length) && (
              <div className="rounded-2xl bg-secondary p-5">
                <p className="eyebrow mb-1.5">How busy does it look?</p>
                {d.sceneSummary && <p className="max-w-3xl text-sm leading-relaxed">{d.sceneSummary}</p>}
                {d.signals?.length ? (
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {d.signals.map((x, i) => <li key={i} className="flex flex-wrap items-baseline gap-x-2"><span>• {x.text}</span><SourceLink url={x.source} verified={v} /></li>)}
                  </ul>
                ) : null}
                <p className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground"><StatusBadge status="subjective" /> A reading of what public search results show, not a census.</p>
              </div>
            )}
            <Sub title="Online communities" count={d.communities?.length ?? 0}>
              {d.communities?.length ? (
                <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-card">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="text-xs text-muted-foreground"><tr><th className="px-3 py-2.5 text-left font-medium">Group</th><th className="px-3 py-2.5 text-left font-medium">Where</th><th className="px-3 py-2.5 text-left font-medium">About</th><th className="px-3 py-2.5 text-right font-medium">Members</th><th className="px-3 py-2.5 text-left font-medium">English</th></tr></thead>
                    <tbody>
                      {[...d.communities].sort((a, b) => (b.members ?? -1) - (a.members ?? -1)).map((c, i) => (
                        <tr key={i} className="border-t border-[var(--hairline)] align-top">
                          <td className="px-3 py-2.5">{c.url ? <a href={c.url} target="_blank" rel="noreferrer" className="font-medium underline decoration-dotted underline-offset-2">{c.name}</a> : <span className="font-medium">{c.name}</span>}{c.note && <p className="mt-0.5 max-w-md text-xs leading-relaxed text-muted-foreground">{c.note}</p>}</td>
                          <td className="px-3 py-2.5 capitalize">{c.platform}</td>
                          <td className="px-3 py-2.5 capitalize">{c.topic}</td>
                          <td className="tnum px-3 py-2.5 text-right" title={c.membersAsOf ?? undefined}>{c.members != null ? c.members.toLocaleString("en-GB") : <span className="text-muted-foreground">not shown</span>}</td>
                          <td className="px-3 py-2.5 text-xs">{c.englishSpeaking === "confirmed" ? <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-[var(--lime-ink)]">Confirmed</span> : <span className="text-muted-foreground">Unknown</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <Empty>No Strava clubs, Facebook groups, subreddits or Meetup groups found for this town yet.</Empty>}
              <p className="mt-2 text-[11px] text-muted-foreground">Member counts are as shown in search results on the research date and may be out of date.</p>
            </Sub>
            <Sub title="Confirmed English-speaking" count={confirmed.length}>
              {confirmed.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{confirmed.map((c, i) => <ClubCard key={c.id ?? i} club={c} verified={v} onDelete={c.userAdded ? () => setNotes(d.id, { clubs: n.clubs.filter((x) => x.id !== c.id) }) : undefined} />)}</div> : <Empty>No club here has been confirmed as English-speaking. That is “not confirmed”, not “none exist”.</Empty>}
            </Sub>
            <Sub title="Language not confirmed" count={unknownLang.length}>
              {unknownLang.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{unknownLang.map((c, i) => <ClubCard key={c.id ?? i} club={c} verified={v} onDelete={c.userAdded ? () => setNotes(d.id, { clubs: n.clubs.filter((x) => x.id !== c.id) }) : undefined} />)}</div> : <Empty>No other clubs sourced yet.</Empty>}
            </Sub>
          </div>
        </Section>

        <Section id="climate" title="Climate" kicker={d.climate ? `Monthly averages ${d.climate.period}` : "Monthly averages"} aside={<Legend series={series} />}>
          {d.climate ? (
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <ClimateChart title="Daytime temperature" subtitle="Average daily maximum, °C" metric="tempDayC" unit="°C" series={series} />
                <ClimateChart title="Night-time temperature" subtitle="Average daily minimum, °C" metric="tempNightC" unit="°C" series={series} />
                <ClimateChart title="Sunshine" subtitle="Hours per day" metric="sunshineHoursPerDay" unit=" h" series={series} zeroBased />
                <ClimateChart title="Rainfall" subtitle="Monthly total, mm" metric="rainfallMm" unit=" mm" digits={0} series={series} zeroBased />
                <ClimateChart title="Wind" subtitle="Daily mean wind speed, km/h" metric="windKmh" unit=" km/h" series={series} zeroBased />
                <div className="overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-card p-4 sm:p-5">
                  <h3 className="mb-1 text-sm font-semibold">{d.name} month by month</h3>
                  <p className="mb-3 text-xs text-muted-foreground">{r.sun ? `About ${r.sun.dryDays} dry days a year. Modelled sunshine: ${r.sun.hours.toLocaleString("en-GB")} hours a year, which reads well above weather-station records, so use it only to compare months, not as a real total.` : ""}</p>
                  <table className="tnum w-full text-xs">
                    <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-medium">Month</th><th className="text-right font-medium">Day °C</th><th className="text-right font-medium">Night °C</th><th className="text-right font-medium">Sun h</th><th className="text-right font-medium">Rain mm</th><th className="text-right font-medium">Wet days</th><th className="text-right font-medium">Wind km/h</th></tr></thead>
                    <tbody>{d.climate.monthly.map((x, i) => <tr key={i} className={cn("border-t border-[var(--hairline)]", i === state.month && "bg-accent/60 font-medium")}><td className="py-1">{MONTHS[i]}</td><td className="text-right">{x.tempDayC.toFixed(1)}</td><td className="text-right">{x.tempNightC.toFixed(1)}</td><td className="text-right">{x.sunshineHoursPerDay.toFixed(1)}</td><td className="text-right">{x.rainfallMm}</td><td className="text-right">{x.rainyDays.toFixed(1)}</td><td className="text-right">{x.windKmh.toFixed(1)}</td></tr>)}</tbody>
                  </table>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-muted-foreground">
                <StatusBadge status="verified" /> <SourceLink url={d.climate.source.url} verified={d.climate.source.verified} label="Open-Meteo Historical Weather API" />
                <span>{d.climate.method}{d.climate.gridPoint ? ` Grid point ${d.climate.gridPoint.lat.toFixed(2)}, ${d.climate.gridPoint.lon.toFixed(2)} at ${d.climate.gridPoint.elevationM} m.` : ""}</span>
              </div>
            </div>
          ) : <Empty>{liveClimateAvailable() ? <>Climate for this town is being fetched from Open-Meteo by your browser. If it does not appear, run <code>npm run data:climate</code>.</> : "Climate for this town has not been downloaded yet, so its weather scores are left out for now."}</Empty>}
        </Section>

        <Section id="beaches" title="Beaches" kicker="Within easy reach">
          <div className="space-y-5">
            {beachScore(d) != null ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted px-3.5 py-2.5 text-xs leading-relaxed">
                <StatusBadge status="estimate" />
                <span><span className="tnum font-semibold">{beachScore(d)}/10</span> calculated from the beaches listed below: sand type (white and golden score highest), natural or artificial, and distance from the centre.{d.ratings?.beach ? ` Editorial view: ${d.ratings.beach.value}/10. ${d.ratings.beach.rationale}` : ""}</span>
                {n.myRatings.beach != null && <span className="tnum rounded-full bg-card px-2 py-0.5 font-medium">My rating: {n.myRatings.beach}/10</span>}
              </div>
            ) : (
              <>
                <RatingNote value={d.ratings?.beach?.value} rationale={d.ratings?.beach?.rationale} mine={n.myRatings.beach} />
                <p className="text-[11px] text-muted-foreground">Fewer than two beaches are listed, so the score uses the editorial rating instead of the calculation.</p>
              </>
            )}
            {d.beaches?.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {d.beaches.map((b, i) => (
                  <article key={i} className="overflow-hidden rounded-2xl border border-[var(--hairline)] bg-card">
                    {b.photo && <DestinationPhoto photo={b.photo} name={b.name} className="aspect-[16/9]" />}
                    <div className="space-y-2 p-4">
                      <div className="flex items-baseline justify-between gap-2"><h4 className="font-semibold">{b.name}</h4><span className="tnum shrink-0 text-xs text-muted-foreground">{b.distanceKm != null ? `${b.distanceKm} km from centre` : "distance unknown"}</span></div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium"><span className="size-2.5 rounded-full border border-black/15" style={{ background: SAND[b.sand].swatch }} />{SAND[b.sand].label}</span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{b.origin === "unknown" ? "Natural or artificial: not confirmed" : b.origin === "natural" ? "Natural" : "Artificial"}</span>
                      </div>
                      {b.note && <p className="text-xs leading-relaxed text-muted-foreground">{b.note}</p>}
                      <SourceLink url={b.source} verified={v} />
                    </div>
                  </article>
                ))}
              </div>
            ) : <Empty>No beaches researched for this town yet.</Empty>}
          </div>
        </Section>

        <Section id="affordability" title="Affordability" kicker="Buying and renting" aside={<CurrencyToggle />}>
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {fig("Average asking price to buy", prop?.pricePerSqmEur, 0, " / m²", benchmark?.d.property?.pricePerSqmEur?.value)}
              {fig("Average asking rent", prop?.rentPerSqmEur, 1, " / m² / month", benchmark?.d.property?.rentPerSqmEur?.value)}
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-card px-5 py-2">
              <table className="w-full min-w-[520px] text-sm">
                <tbody className="[&>tr:first-child]:border-0">
                  {rangeRow("Typical two-bedroom home", prop?.twoBedEur)}
                  {rangeRow("Typical three-bedroom home", prop?.threeBedEur)}
                  {rangeRow("Long-term rent, two-bedroom, per month", prop?.longTermRentEur)}
                  {rangeRow("Room in a shared flat, per month", prop?.roomRentEur)}
                </tbody>
              </table>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-secondary p-5">
                <p className="eyebrow mb-1.5">What around £180,000 buys</p>
                {prop?.budget180kGbp ? <p className="text-sm leading-relaxed">{prop.budget180kGbp}</p> : <StatusBadge status="missing" />}
                <p className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground"><StatusBadge status="estimate" /> A description of the price band, not real listings. Use the links to see what is on the market today.</p>
              </div>
              <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
                <p className="eyebrow mb-2">Property listing websites</p>
                {prop?.listingLinks.length ? <ul className="space-y-1.5 text-sm">{prop.listingLinks.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{l.label} <ExternalLink className="size-3" /></a></li>)}</ul> : <StatusBadge status="missing" />}
                <p className="mt-3 text-[11px] text-muted-foreground">Save listings you like under <a href="#research" className="underline">My research</a>.</p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">Prices are converted at £{state.gbpPerEur.toFixed(2)} per €1 — an illustrative rate you can change on the Shortlist page.</p>
          </div>
        </Section>

        <Section id="town" title="Town life" kicker="Living and working here">
          <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div className="space-y-4">
              <RatingNote value={d.ratings?.townLife?.value} rationale={d.ratings?.townLife?.rationale} mine={n.myRatings.townLife} />
              {d.nearCity && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted px-3.5 py-2.5 text-xs leading-relaxed">
                  <StatusBadge status="estimate" />
                  <span><span className="font-semibold">Nearest city: {d.nearCity.name}, about {d.nearCity.minutes} minutes.</span> {d.nearCity.note} That gives a “city within reach” score of <span className="tnum font-semibold">{r.scores.cityReach?.toFixed(1) ?? "–"}/10</span>, against {r.scores.townLife?.toFixed(1) ?? "–"} for the town on its own.</span>
                </div>
              )}
              <Prose label="Atmosphere:" text={town?.cosmopolitan} />
              <Prose label="International community:" text={town?.internationalCommunity} />
              <Prose label="Restaurants and cafés:" text={town?.dining} />
              <Prose label="Remote working:" text={town?.remoteWork} />
              {town?.seasonality && <p className="max-w-3xl text-sm leading-relaxed"><span className="font-medium">Through the year:</span> <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize">{town.seasonality}</span> {town.seasonalityNote}</p>}
              <Sub title="Coworking spaces" count={town?.coworking.length ?? 0}><ItemList items={(town?.coworking ?? []).map((c) => ({ ...c, source: c.source }))} verified={v} empty="No coworking spaces sourced yet." /></Sub>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
                <p className="eyebrow mb-2 flex items-center gap-1.5"><Plane className="size-3" /> Getting there</p>
                {d.airport ? (
                  <>
                    <p className="text-sm font-medium">{d.airport.name}{d.airport.code ? ` (${d.airport.code})` : ""}</p>
                    <p className="tnum text-sm text-muted-foreground">{[d.airport.distanceKm != null && `${d.airport.distanceKm} km`, d.airport.driveMinutes != null && `about ${d.airport.driveMinutes} min by car`].filter(Boolean).join(" · ") || "Distance not recorded"}</p>
                    <p className="mt-1 text-sm">UK flights: {d.airport.ukFlights ?? <span className="text-muted-foreground italic">not confirmed</span>}</p>
                    <div className="mt-2 flex items-center gap-2">{d.airport.source ? <SourceLink url={d.airport.source} verified={v} /> : <><StatusBadge status="estimate" /><span className="text-[11px] text-muted-foreground">approximate, no source recorded</span></>}</div>
                  </>
                ) : <StatusBadge status="missing" />}
                <div className="mt-3"><RatingNote value={d.ratings?.accessibility?.value} rationale={d.ratings?.accessibility?.rationale} mine={n.myRatings.accessibility} /></div>
              </div>
              <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
                <p className="eyebrow mb-2 flex items-center gap-1.5"><Bus className="size-3" /> Getting around without a car</p>
                {d.transport ? (
                  <div className="space-y-2 text-sm leading-relaxed">
                    {d.transport.carFree && <p><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">Car-free living: {d.transport.carFree}</span></p>}
                    {d.transport.summary && <p>{d.transport.summary}</p>}
                    {d.transport.busHub && <p><span className="text-muted-foreground">Bus hub:</span> {d.transport.busHub}</p>}
                    {d.transport.operators.length > 0 && <p><span className="text-muted-foreground">Operators:</span> {d.transport.operators.map((o, i) => <span key={i}>{i > 0 && ", "}{o.url ? <a href={o.url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2">{o.name}</a> : o.name}</span>)}</p>}
                    <p><span className="text-muted-foreground">Rail, tram or metro:</span> {d.transport.rail ?? "none found"}</p>
                    {d.transport.airportLink && <p><span className="text-muted-foreground">To the airport:</span> {d.transport.airportLink}</p>}
                    <div className="flex flex-wrap gap-x-3 gap-y-1">{d.transport.sources.slice(0, 4).map((u) => <SourceLink key={u} url={u} verified={v} />)}</div>
                  </div>
                ) : <StatusBadge status="missing" />}
                <div className="mt-3"><RatingNote value={d.ratings?.transport?.value} rationale={d.ratings?.transport?.rationale} mine={n.myRatings.transport} /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
                  <p className="eyebrow mb-2">Advantages</p>
                  {town?.pros.length ? <ul className="space-y-1.5 text-sm">{town.pros.map((p, i) => <li key={i} className="flex gap-2"><Plus className="mt-0.5 size-3.5 shrink-0 text-[var(--lime-ink)]" />{p}</li>)}</ul> : <StatusBadge status="missing" />}
                </div>
                <div className="rounded-2xl border border-[var(--hairline)] bg-card p-5">
                  <p className="eyebrow mb-2">Disadvantages</p>
                  {town?.cons.length ? <ul className="space-y-1.5 text-sm">{town.cons.map((p, i) => <li key={i} className="flex gap-2"><Minus className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />{p}</li>)}</ul> : <StatusBadge status="missing" />}
                </div>
              </div>
              <p className="flex items-center gap-2 text-[11px] text-muted-foreground"><StatusBadge status="subjective" /> Descriptions and pros and cons are editorial summaries.</p>
            </div>
          </div>
          <div className="mt-8">
            <Map points={points} fitKey={d.id} className="h-80 w-full" />
            <p className="mt-2 text-xs text-muted-foreground">Town centre, plus beaches (B), climbs (▲) and club meeting points (C) that have known coordinates. More layers on the <Link href="/map" className="underline">full map</Link>.</p>
          </div>
        </Section>

        <Section id="research" title="My research" kicker="Private to this browser">
          <ResearchPanel id={d.id} editorial={Object.fromEntries(Object.entries(d.ratings ?? {}).map(([k, val]) => [k, val?.value ?? null]))} />
        </Section>
      </div>
    </div>
  );
}
