"use client";

import Link from "next/link";
import { Check, Lock, Plus } from "lucide-react";
import type { Destination } from "@/lib/types";
import { useWithClimate } from "@/lib/climate";
import { BENCHMARK_ID, MAX_COMPARE, useMoney, useStore } from "@/lib/store";
import { useRanked, type Ranked } from "@/hooks/use-ranked";
import { cn } from "@/lib/utils";
import { ClimateChart, Legend, ValueBars, type Series } from "@/components/charts";
import { StatusBadge } from "@/components/source-badge";

const SAND_LABEL: Record<string, string> = { white: "white sand", golden: "golden sand", "black-volcanic": "black volcanic sand", pebble: "pebble", rocky: "rocky", mixed: "mixed", unknown: "type unknown" };

function ScoreCell({ value, color, children }: { value: number | null; color: string; children?: React.ReactNode }) {
  return (
    <td className="border-l border-[var(--hairline)] px-3 py-3 align-top">
      <div className="flex items-center gap-2">
        <span className={cn("tnum w-8 text-sm font-semibold", value == null && "font-normal text-muted-foreground")}>{value == null ? "–" : value.toFixed(1)}</span>
        <div className="h-1.5 flex-1 rounded-full bg-muted">{value != null && <div className="h-full rounded-full" style={{ width: `${value * 10}%`, background: color }} />}</div>
      </div>
      <div className="mt-1.5 space-y-0.5 text-[11px] leading-snug text-muted-foreground">{value == null && <div>No data yet</div>}{children}</div>
    </td>
  );
}

export function CompareView({ destinations: base }: { destinations: Destination[] }) {
  const destinations = useWithClimate(base);
  const { compareIds, toggleCompare, slotOf } = useStore();
  const money = useMoney();
  const { ranked } = useRanked(destinations);
  const byId = Object.fromEntries(ranked.map((r) => [r.d.id, r]));
  const sel = compareIds.map((id) => byId[id]).filter(Boolean) as Ranked[];
  const color = (id: string) => `var(--series-${slotOf(id) ?? 0})`;
  const series: Series[] = sel.map((r) => ({ id: r.d.id, name: r.d.name, color: color(r.d.id), monthly: r.d.climate?.monthly }));
  const regions = [...new Set(destinations.map((d) => d.region))];
  const full = compareIds.length >= MAX_COMPARE;
  const bars = (get: (r: Ranked) => number | null | undefined, note?: (r: Ranked) => string | undefined) => sel.map((r) => ({ id: r.d.id, name: r.d.name, color: color(r.d.id), value: get(r) ?? null, note: note?.(r) }));
  const rangeText = (x?: { low: number; high: number } | null) => (x ? `${money(x.low, { compact: x.low >= 10000 })}–${money(x.high, { compact: x.high >= 10000 })}` : "–");

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      <section className="pt-10 pb-6 md:pt-14">
        <p className="eyebrow">Compare</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Side by side, against Palma</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Pick up to {MAX_COMPARE - 1} destinations. Palma stays in as the reference, and each town keeps the same colour in every chart.</p>
      </section>

      <div className="space-y-3 rounded-2xl border border-[var(--hairline)] bg-card p-4">
        {regions.map((region) => (
          <div key={region} className="flex flex-wrap items-center gap-1.5">
            <span className="w-24 shrink-0 text-xs text-muted-foreground">{region}</span>
            {destinations.filter((d) => d.region === region).map((d) => {
              const slot = slotOf(d.id);
              const locked = d.id === BENCHMARK_ID;
              return (
                <button
                  key={d.id}
                  onClick={() => toggleCompare(d.id)}
                  disabled={locked || (full && slot == null)}
                  aria-pressed={slot != null}
                  title={locked ? "Reference destination — always selected" : full && slot == null ? "Remove one to add another" : undefined}
                  className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", slot != null ? "border-transparent text-white" : "text-muted-foreground hover:text-foreground disabled:opacity-40")}
                  style={slot != null ? { background: `var(--series-${slot})` } : undefined}
                >
                  {locked ? <Lock className="size-3" /> : slot != null ? <Check className="size-3" /> : <Plus className="size-3" />}
                  {d.name}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sticky top-14 z-30 -mx-4 mt-4 border-b border-[var(--hairline)] bg-background/90 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
        <Legend series={series} />
      </div>

      {sel.length < 2 && <p className="mt-6 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Add a destination above, or use the Compare button on any card in <Link href="/" className="underline">Explore</Link>.</p>}

      <h2 className="mt-10 mb-4 text-xl font-semibold">Climate through the year</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <ClimateChart title="Daytime temperature" subtitle="Average daily maximum, °C" metric="tempDayC" unit="°C" series={series} />
        <ClimateChart title="Night-time temperature" subtitle="Average daily minimum, °C" metric="tempNightC" unit="°C" series={series} />
        <ClimateChart title="Sunshine" subtitle="Average hours of sunshine per day" metric="sunshineHoursPerDay" unit=" h" series={series} zeroBased />
        <ClimateChart title="Rainfall" subtitle="Average monthly total, mm" metric="rainfallMm" unit=" mm" digits={0} series={series} zeroBased />
        <ClimateChart title="Wind" subtitle="Average daily mean wind speed at 10 m, km/h" metric="windKmh" unit=" km/h" series={series} zeroBased />
        <div className="rounded-2xl border border-dashed border-[var(--hairline)] p-5 text-xs leading-relaxed text-muted-foreground">
          <p className="mb-2 font-medium text-foreground">About these figures <StatusBadge status="verified" className="ml-1" /></p>
          Monthly means for 2015–2024 from the Open-Meteo Historical Weather API (ERA5 reanalysis), taken at each town&apos;s own coordinates, so the north and south of an island differ. It is modelled grid data (cells of roughly 10 km), not a weather-station record: steep coasts and valleys can be a degree or two off. Modelled sunshine reads well above station records and under-states local cloud, so compare its shape through the year, not its totals; temperature and rainfall are more dependable.
        </div>
      </div>

      <h2 className="mt-12 mb-4 text-xl font-semibold">Property and rent</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <ValueBars title="Asking price to buy" subtitle="Average per m²" rows={bars((r) => r.d.property?.pricePerSqmEur?.value, (r) => [r.d.property?.pricePerSqmEur?.period, r.d.property?.pricePerSqmEur?.status].filter(Boolean).join(" · "))} format={(v) => money(v)} />
        <ValueBars title="Asking rent" subtitle="Average per m² per month" rows={bars((r) => r.d.property?.rentPerSqmEur?.value, (r) => [r.d.property?.rentPerSqmEur?.period, r.d.property?.rentPerSqmEur?.status].filter(Boolean).join(" · "))} format={(v) => money(v, { digits: 1 })} />
      </div>

      <h2 className="mt-12 mb-4 text-xl font-semibold">Sport, beaches and town life</h2>
      <div className="overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-card">
        <table className="w-full text-sm" style={{ minWidth: 180 + sel.length * 190 }}>
          <thead>
            <tr>
              <th className="w-44 px-4 py-3 text-left text-xs font-medium text-muted-foreground">Scores are 0–10</th>
              {sel.map((r) => (
                <th key={r.d.id} className="border-l border-[var(--hairline)] px-3 py-3 text-left">
                  <Link href={`/destinations/${r.d.id}`} className="inline-flex items-center gap-1.5 font-semibold hover:underline">
                    <span className="size-2.5 rounded-full" style={{ background: color(r.d.id) }} />
                    {r.d.name}
                  </Link>
                  <div className="text-xs font-normal text-muted-foreground">Overall {r.overall.score ?? "–"}/100{r.rank ? ` · #${r.rank}` : ""}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t [&>tr]:border-[var(--hairline)]">
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Cycling terrain<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => {
                const climbs = r.d.cycling?.climbs ?? [];
                const top = [...climbs].sort((a, b) => (b.elevationGainM ?? 0) - (a.elevationGainM ?? 0))[0];
                return (
                  <ScoreCell key={r.d.id} value={r.scores.cycling} color={color(r.d.id)}>
                    <div>{climbs.length} climbs listed</div>
                    {top?.elevationGainM && <div>Biggest: {top.name} (+{top.elevationGainM} m)</div>}
                  </ScoreCell>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Running<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.running} color={color(r.d.id)}>
                  <div>{r.d.running?.parkruns.length ? `${r.d.running.parkruns.length} parkrun` : "No parkrun found"}</div>
                  <div>{r.d.running?.tracks.length ?? 0} tracks listed</div>
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Hiking<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.hiking} color={color(r.d.id)}>
                  {r.d.hiking && <div>{r.d.hiking.routes.length} routes listed</div>}
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Swimming<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => {
                const sw = r.d.swimming;
                const fifty = sw?.pools.some((p) => (p.lengthM ?? 0) >= 50);
                return (
                  <ScoreCell key={r.d.id} value={r.scores.swimming} color={color(r.d.id)}>
                    {sw && <div>{sw.pools.length} pools{fifty ? ", incl. 50 m" : ""} · {sw.openWater.length} sea spots</div>}
                    {sw?.seaTemp?.winterC != null && <div>Sea {sw.seaTemp.winterC}°C winter{sw.seaTemp.summerC != null ? `, ${sw.seaTemp.summerC}°C summer` : ""}</div>}
                  </ScoreCell>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Sporting facilities<div className="mt-1 text-[11px] font-normal text-muted-foreground">Sourced places only; a low count may mean “not researched yet”.</div></th>
              {sel.map((r) => {
                const pl = [...(r.d.cycling?.places ?? []), ...(r.d.pois?.items ?? [])];
                const n = (t: string[]) => pl.filter((p) => t.includes(p.type)).length;
                return (
                  <td key={r.d.id} className="border-l border-[var(--hairline)] px-3 py-3 align-top text-xs leading-relaxed text-muted-foreground">
                    <div><span className="tnum font-medium text-foreground">{n(["shop", "repair", "rental"])}</span> bike shops, hire &amp; repair</div>
                    <div><span className="tnum font-medium text-foreground">{n(["cafe"])}</span> cycling cafés</div>
                    <div><span className="tnum font-medium text-foreground">{(r.d.running?.shops.length ?? 0) + n(["running-shop"])}</span> running shops</div>
                    <div><span className="tnum font-medium text-foreground">{n(["outdoor-shop"])}</span> outdoor &amp; trail shops</div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Sporting communities<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.community} color={color(r.d.id)}>
                  <div>{r.counts.total} clubs and groups sourced</div>
                  <div>{r.counts.english} confirmed English-speaking</div>
                  <div>{r.counts.total - r.counts.english} language unknown</div>
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Online communities<div className="mt-1 text-[11px] font-normal text-muted-foreground">Strava, Facebook, Reddit, Meetup and similar groups found.</div></th>
              {sel.map((r) => {
                const cs = r.d.communities ?? [];
                const top = [...cs].filter((c) => c.members != null).sort((a, b) => b.members! - a.members!)[0];
                const plats = [...new Set(cs.map((c) => c.platform))];
                return (
                  <td key={r.d.id} className="border-l border-[var(--hairline)] px-3 py-3 align-top text-xs leading-relaxed text-muted-foreground">
                    <div><span className="tnum font-medium text-foreground">{cs.length}</span> groups found{plats.length ? ` (${plats.join(", ")})` : ""}</div>
                    {top && <div>Largest with a count: {top.name}, {top.members!.toLocaleString("en-GB")}</div>}
                    <div>{cs.filter((c) => c.englishSpeaking === "confirmed").length} confirmed English-language</div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Beach quality<div className="mt-1 text-[11px] font-normal text-muted-foreground">Calculated from listed beaches where there are two or more.</div></th>
              {sel.map((r) => {
                const types = [...new Set((r.d.beaches ?? []).map((b) => SAND_LABEL[b.sand]))];
                return (
                  <ScoreCell key={r.d.id} value={r.scores.beaches} color={color(r.d.id)}>
                    <div>{(r.d.beaches ?? []).length} beaches listed</div>
                    {types.length > 0 && <div>{types.join(", ")}</div>}
                  </ScoreCell>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Year-round town life<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.townLife} color={color(r.d.id)}>
                  {r.d.townLife?.seasonality && <div className="first-letter:uppercase">{r.d.townLife.seasonality}</div>}
                  {r.d.population && <div>Population {r.d.population.value.toLocaleString("en-GB")}</div>}
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Accessibility<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.accessibility} color={color(r.d.id)}>
                  {r.d.airport && <div>{r.d.airport.code ?? r.d.airport.name}{r.d.airport.driveMinutes ? ` · ${r.d.airport.driveMinutes} min drive` : ""}</div>}
                  {r.d.airport?.ukFlights && <div>UK flights: {r.d.airport.ukFlights}</div>}
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Within an hour<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => {
                const w = r.d.withinHour;
                return (
                  <ScoreCell key={r.d.id} value={r.scores.withinHour} color={color(r.d.id)}>
                    {w && <div>{(["mountains", "coast", "towns", "nature"] as const).map((k) => `${k} ${w.scores[k]?.value ?? "–"}`).join(" · ")}</div>}
                    {w?.highestPointM != null && <div>High ground to {w.highestPointM.toLocaleString("en-GB")} m</div>}
                    {w && <div>{w.highlights.length} places listed</div>}
                  </ScoreCell>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Public transport<div className="mt-1"><StatusBadge status="subjective" /></div></th>
              {sel.map((r) => (
                <ScoreCell key={r.d.id} value={r.scores.transport} color={color(r.d.id)}>
                  {r.d.transport?.carFree && <div>Car-free living: {r.d.transport.carFree}</div>}
                  {r.d.transport?.busHub && <div>{r.d.transport.busHub}</div>}
                  {r.d.transport && <div>{r.d.transport.rail ? "Rail or tram" : "No rail"}</div>}
                </ScoreCell>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-3 text-left align-top font-medium">Typical prices<div className="mt-1"><StatusBadge status="estimate" /></div></th>
              {sel.map((r) => (
                <td key={r.d.id} className="tnum border-l border-[var(--hairline)] px-3 py-3 align-top text-xs leading-relaxed text-muted-foreground">
                  <div>2-bed <span className="font-medium text-foreground">{rangeText(r.d.property?.twoBedEur)}</span></div>
                  <div>3-bed <span className="font-medium text-foreground">{rangeText(r.d.property?.threeBedEur)}</span></div>
                  <div>Rent/mo <span className="font-medium text-foreground">{rangeText(r.d.property?.longTermRentEur)}</span></div>
                  <div>Room/mo <span className="font-medium text-foreground">{rangeText(r.d.property?.roomRentEur)}</span></div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
