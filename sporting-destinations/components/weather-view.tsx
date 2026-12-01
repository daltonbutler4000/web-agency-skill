"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, LineChart as LineIcon, Lock, Plus, Table2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Destination, MonthClimate } from "@/lib/types";
import { MONTHS, MONTHS_LONG } from "@/lib/scoring";
import { useWithClimate } from "@/lib/climate";
import { BENCHMARK_ID, MAX_COMPARE, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/source-badge";

type MetricKey = "tempDayC" | "tempNightC" | "rainfallMm" | "rainyDays" | "windKmh" | "sunshineHoursPerDay";

const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/** One metric per view, one hue per metric (light = low, strong = high). */
const METRICS: { key: MetricKey; label: string; unit: string; digits: number; hue: string; annualLabel: string; annual: (m: MonthClimate[]) => number; lowIsGood?: boolean; note?: string }[] = [
  { key: "tempDayC", label: "Daytime temperature", unit: "°C", digits: 0, hue: "#e2621b", annualLabel: "Year avg", annual: (m) => mean(m.map((x) => x.tempDayC)) },
  { key: "tempNightC", label: "Night-time temperature", unit: "°C", digits: 0, hue: "#c2478c", annualLabel: "Year avg", annual: (m) => mean(m.map((x) => x.tempNightC)) },
  { key: "rainfallMm", label: "Rainfall", unit: " mm", digits: 0, hue: "#2470c8", annualLabel: "Year total", annual: (m) => m.reduce((s, x) => s + x.rainfallMm, 0), lowIsGood: true },
  { key: "rainyDays", label: "Wet days", unit: "", digits: 0, hue: "#2470c8", annualLabel: "Dry days / yr", annual: (m) => 365 - m.reduce((s, x) => s + x.rainyDays, 0), note: "Days with at least 1 mm of rain. The year column shows dry days." },
  { key: "windKmh", label: "Wind", unit: " km/h", digits: 0, hue: "#6a4ce2", annualLabel: "Year avg", annual: (m) => mean(m.map((x) => x.windKmh)), lowIsGood: true },
  { key: "sunshineHoursPerDay", label: "Sunshine (modelled)", unit: " h", digits: 1, hue: "#c98a00", annualLabel: "Hours / yr", annual: (m) => m.reduce((s, x, i) => s + x.sunshineHoursPerDay * DAYS[i], 0), note: "Modelled sunshine reads well above weather-station records and under-states local cloud. Compare the shape through the year, not the totals." },
];

type SortCol = "name" | "year" | number; // number = month index

export function WeatherView({ destinations: base }: { destinations: Destination[] }) {
  const destinations = useWithClimate(base);
  const { state, update, slotOf, toggleCompare, compareIds } = useStore();
  const [view, setView] = useState<"table" | "chart">("table");
  const [hover, setHover] = useState<string | null>(null);
  const [metric, setMetric] = useState<MetricKey>("tempDayC");
  const [regions, setRegions] = useState<string[]>([]);
  const [sort, setSort] = useState<SortCol>(state.month);
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const M = METRICS.find((x) => x.key === metric)!;
  const allRegions = useMemo(() => [...new Set(destinations.map((d) => d.region))], [destinations]);

  const withData = destinations.filter((d) => d.climate?.monthly.length === 12);
  const missing = destinations.filter((d) => !d.climate);
  // One colour scale for the whole table, so every cell is comparable with every other.
  const all = withData.flatMap((d) => d.climate!.monthly.map((x) => x[metric]));
  const lo = Math.min(...all), hi = Math.max(...all);
  const shade = (v: number) => `color-mix(in srgb, ${M.hue} ${Math.round(6 + ((v - lo) / (hi - lo || 1)) * 62)}%, transparent)`;

  const rows = useMemo(() => {
    const list = withData.filter((d) => !regions.length || regions.includes(d.region) || d.id === BENCHMARK_ID);
    const val = (d: Destination): number | string => (sort === "name" ? d.name : sort === "year" ? M.annual(d.climate!.monthly) : d.climate!.monthly[sort][metric]);
    const mul = dir === "asc" ? 1 : -1;
    const sorted = [...list].sort((a, b) => {
      const va = val(a), vb = val(b);
      return (typeof va === "string" ? va.localeCompare(vb as string) : va - (vb as number)) * mul || a.name.localeCompare(b.name);
    });
    // Palma stays on top as the reference row.
    return [...sorted.filter((d) => d.id === BENCHMARK_ID), ...sorted.filter((d) => d.id !== BENCHMARK_ID)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinations, regions, sort, dir, metric]);

  const onSort = (c: SortCol) => {
    if (c === sort) setDir(dir === "asc" ? "desc" : "asc");
    else { setSort(c); setDir(c === "name" ? "asc" : "desc"); }
    if (typeof c === "number") update({ month: c });
  };
  const arrow = (c: SortCol) => (sort === c ? (dir === "asc" ? <ArrowUp className="inline size-3" /> : <ArrowDown className="inline size-3" />) : null);
  const fmt = (v: number) => v.toFixed(M.digits);
  const bench = withData.find((d) => d.id === BENCHMARK_ID);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      <section className="pt-10 pb-6 md:pt-14">
        <p className="eyebrow">Weather</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">The whole year, town by town</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Monthly averages for 2015–2024 at each town&apos;s own location. Pick a measure, then click a month to sort by it. Palma stays on the top row as the reference; the small figure under each value is the difference from Palma.
        </p>
      </section>

      <div className="mb-3 inline-flex rounded-lg border bg-card p-0.5" role="group" aria-label="View">
        {([["table", Table2, "Table"], ["chart", LineIcon, "Line graph"]] as const).map(([v, Icon, label]) => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Measure">
        {METRICS.map((x) => (
          <button key={x.key} onClick={() => setMetric(x.key)} aria-pressed={metric === x.key} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", metric === x.key ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Region</span>
        {allRegions.map((r) => (
          <button key={r} onClick={() => setRegions(regions.includes(r) ? regions.filter((x) => x !== r) : [...regions, r])} aria-pressed={regions.includes(r)} className={cn("rounded-full border px-2.5 py-1 text-xs", regions.includes(r) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {r}
          </button>
        ))}
        {regions.length > 0 && <button onClick={() => setRegions([])} className="ml-1 text-xs text-muted-foreground underline">all regions</button>}
      </div>

      {M.note && <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><StatusBadge status="estimate" /> {M.note}</p>}

      {view === "chart" ? (
        <WeatherChart rows={rows} metric={metric} unit={M.unit} digits={M.digits} label={M.label} hover={hover} setHover={setHover} slotOf={slotOf} toggleCompare={toggleCompare} full={compareIds.length >= MAX_COMPARE} />
      ) : (
        <>
      <div className="overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-card">
        <table className="tnum w-full min-w-[980px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{M.label} by month for each destination</caption>
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left font-medium" aria-sort={sort === "name" ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                <button onClick={() => onSort("name")} className="hover:text-foreground">Destination {arrow("name")}</button>
              </th>
              {MONTHS.map((m, i) => (
                <th key={m} scope="col" title={`Sort by ${MONTHS_LONG[i]}`} className={cn("px-1 py-2.5 text-center font-medium", sort === i && "text-foreground")} aria-sort={sort === i ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                  <button onClick={() => onSort(i)} className="hover:text-foreground">{m} {arrow(i)}</button>
                </th>
              ))}
              <th scope="col" className={cn("px-3 py-2.5 text-right font-medium whitespace-nowrap", sort === "year" && "text-foreground")} aria-sort={sort === "year" ? (dir === "asc" ? "ascending" : "descending") : "none"}>
                <button onClick={() => onSort("year")} className="hover:text-foreground">{M.annualLabel} {arrow("year")}</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const m = d.climate!.monthly;
              const isBench = d.id === BENCHMARK_ID;
              const year = M.annual(m);
              return (
                <tr key={d.id} className={cn(isBench && "[&>*]:border-b-2 [&>*]:border-[var(--border)]")}>
                  <th scope="row" className="sticky left-0 z-10 max-w-44 border-t border-[var(--hairline)] bg-card px-3 py-1.5 text-left font-normal">
                    <Link href={`/destinations/${d.id}`} className="block truncate font-medium hover:underline">{d.name}</Link>
                    <span className="block truncate text-[11px] text-muted-foreground">{isBench ? "Reference" : d.region}</span>
                  </th>
                  {m.map((x, i) => {
                    const v = x[metric];
                    const delta = bench && !isBench ? v - bench.climate!.monthly[i][metric] : null;
                    return (
                      <td key={i} className={cn("border-t border-[var(--hairline)] p-0.5 text-center", sort === i && "bg-muted/60")} title={`${d.name}, ${MONTHS_LONG[i]}: ${v.toFixed(1)}${M.unit}`}>
                        <div className="rounded-md px-1 py-1.5 leading-tight" style={{ background: shade(v) }}>
                          {fmt(v)}
                          {delta != null && <span className="block text-[10px] text-foreground/60">{Math.abs(delta) < 0.5 * 10 ** -M.digits ? "=" : `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(M.digits)}`}</span>}
                        </div>
                      </td>
                    );
                  })}
                  <td className="border-t border-[var(--hairline)] px-3 text-right font-medium whitespace-nowrap">
                    {Math.round(year).toLocaleString("en-GB")}
                    {metric !== "rainyDays" && metric !== "sunshineHoursPerDay" && metric !== "rainfallMm" ? M.unit : metric === "rainfallMm" ? " mm" : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          {fmt(lo)}{M.unit}
          <span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(to right, color-mix(in srgb, ${M.hue} 6%, transparent), color-mix(in srgb, ${M.hue} 68%, transparent))` }} />
          {fmt(hi)}{M.unit}
        </span>
        <span>One colour scale for the whole table. Units: {M.label.toLowerCase()} in{M.unit.trim() ? ` ${M.unit.trim()}` : " days per month"}.</span>
        {missing.length > 0 && <span>No weather stored yet for: {missing.map((d) => d.name).join(", ")}.</span>}
      </div>
        </>
      )}
      <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        Source: Open-Meteo Historical Weather API (ERA5 reanalysis). These are modelled values for a grid square of roughly 10 km around each town, not weather-station readings, so steep coasts and valleys can be a degree or two off. Temperature and rainfall are the most dependable; sunshine is the least.
      </p>
    </div>
  );
}

const axis = { tick: { fill: "var(--muted-foreground)", fontSize: 11 }, axisLine: false, tickLine: false } as const;

/** Every town as a faint line for context; Palma and the towns picked for comparison in their own colours. */
function WeatherChart({ rows, metric, unit, digits, label, hover, setHover, slotOf, toggleCompare, full }: { rows: Destination[]; metric: MetricKey; unit: string; digits: number; label: string; hover: string | null; setHover: (id: string | null) => void; slotOf: (id: string) => number | null; toggleCompare: (id: string) => void; full: boolean }) {
  const data = MONTHS.map((m, i) => ({ month: m, ...Object.fromEntries(rows.map((d) => [d.id, d.climate!.monthly[i][metric]])) }));
  const picked = rows.filter((d) => slotOf(d.id) != null);
  const rest = rows.filter((d) => slotOf(d.id) == null);
  const name = (id: string) => rows.find((d) => d.id === id)?.name ?? id;
  return (
    <div>
      <figure className="rounded-2xl border border-[var(--hairline)] bg-card p-4 sm:p-5">
        <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">{label} through the year</h2>
          <span className="text-xs text-muted-foreground">{hover && slotOf(hover) == null ? `Pointing at: ${name(hover)}` : "Grey lines are every other town; point at one to name it, or pick towns below."}</span>
        </figcaption>
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {picked.map((d) => (
            <span key={d.id} className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3.5 rounded-full" style={{ background: `var(--series-${slotOf(d.id)})` }} />{d.name}</span>
          ))}
        </div>
        <div className="h-[420px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: -14 }} onMouseLeave={() => setHover(null)}>
              <CartesianGrid stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="month" {...axis} interval={0} />
              <YAxis {...axis} width={48} domain={["auto", "auto"]} />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                content={({ active, payload, label: month }) => {
                  if (!active || !payload?.length) return null;
                  const show = payload.filter((p) => slotOf(String(p.dataKey)) != null || p.dataKey === hover).sort((a, b) => Number(b.value) - Number(a.value));
                  return (
                    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
                      <div className="mb-1 font-medium">{month}</div>
                      {show.map((p) => {
                        const slot = slotOf(String(p.dataKey));
                        return (
                          <div key={String(p.dataKey)} className="flex items-center gap-2">
                            <span className="size-2 rounded-full" style={{ background: slot != null ? `var(--series-${slot})` : "var(--muted-foreground)" }} />
                            <span className="text-muted-foreground">{name(String(p.dataKey))}</span>
                            <span className="tnum ml-auto pl-3 font-medium">{Number(p.value).toFixed(Math.max(digits, 1))}{unit}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                }}
              />
              {rest.map((d) => (
                <Line key={d.id} type="monotone" dataKey={d.id} stroke={hover === d.id ? "var(--foreground)" : "var(--input)"} strokeWidth={hover === d.id ? 2 : 1} dot={false} activeDot={false} isAnimationActive={false} onMouseEnter={() => setHover(d.id)} />
              ))}
              {picked.map((d) => (
                <Line key={d.id} type="monotone" dataKey={d.id} stroke={`var(--series-${slotOf(d.id)})`} strokeWidth={d.id === BENCHMARK_ID ? 3 : 2.5} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </figure>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {rows.map((d) => {
          const slot = slotOf(d.id);
          const locked = d.id === BENCHMARK_ID;
          return (
            <button
              key={d.id}
              onClick={() => toggleCompare(d.id)}
              onMouseEnter={() => setHover(d.id)}
              onMouseLeave={() => setHover(null)}
              disabled={locked || (full && slot == null)}
              aria-pressed={slot != null}
              className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", slot != null ? "border-transparent text-white" : "text-muted-foreground hover:text-foreground disabled:opacity-40")}
              style={slot != null ? { background: `var(--series-${slot})` } : undefined}
            >
              {locked ? <Lock className="size-3" /> : slot != null ? <Check className="size-3" /> : <Plus className="size-3" />}
              {d.name}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Pick up to {MAX_COMPARE - 1} towns to colour. They are the same selection as on the Compare page, and each keeps its colour everywhere.</p>
    </div>
  );
}
