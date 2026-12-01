"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, Table2, X } from "lucide-react";
import type { Destination, SandType } from "@/lib/types";
import { CATEGORIES, MONTHS, MONTHS_LONG, type CategoryKey } from "@/lib/scoring";
import { useMoney, useStore } from "@/lib/store";
import { useWithClimate } from "@/lib/climate";
import { useRanked, type Ranked } from "@/hooks/use-ranked";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { RankingPanel } from "@/components/ranking-panel";
import { Map, type MapPoint } from "@/components/maps/map";
import { DestinationCard } from "./destination-card";
import { DestinationTable } from "./destination-table";

export type SortKey = "overall" | CategoryKey | "weather" | "affordability" | "temp" | "price" | "rent" | "clubs" | "intl" | "online" | "shops" | "rentals" | "cafes" | "sun" | "name";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "overall", label: "Overall lifestyle score" },
  ...CATEGORIES.map((c) => ({ key: c.key as SortKey, label: c.label })),
  { key: "weather", label: "Weather (year-round)" },
  { key: "affordability", label: "Affordability (combined)" },
  { key: "temp", label: "Temperature in selected month" },
  { key: "price", label: "Property price per m²" },
  { key: "rent", label: "Rent per m²" },
  { key: "clubs", label: "Running & cycling clubs" },
  { key: "intl", label: "International clubs" },
  { key: "online", label: "Online communities found" },
  { key: "shops", label: "Sports shops found" },
  { key: "rentals", label: "Bike hire shops found" },
  { key: "cafes", label: "Cycling cafés found" },
  { key: "sun", label: "Dry days per year" },
  { key: "name", label: "Name" },
];
/** Keys where a smaller number is better, so "best first" means ascending. */
const ASC_FIRST: SortKey[] = ["price", "rent", "name"];

const SAND: { key: SandType; label: string }[] = [
  { key: "white", label: "White sand" },
  { key: "golden", label: "Golden sand" },
  { key: "black-volcanic", label: "Black volcanic" },
  { key: "pebble", label: "Pebble" },
  { key: "rocky", label: "Rocky" },
];

type View = "cards" | "table" | "map";
type Show = "all" | "favourites" | "shortlisted" | "visited" | "ruled-out";

function sortValue(r: Ranked, k: SortKey, month: number): number | string | null {
  switch (k) {
    case "overall": return r.overall.score;
    case "weather": return r.weather;
    case "affordability": return r.affordability;
    case "temp": return r.d.climate?.monthly[month]?.tempDayC ?? null;
    case "price": return r.d.property?.pricePerSqmEur?.value ?? null;
    case "rent": return r.d.property?.rentPerSqmEur?.value ?? null;
    case "clubs": return r.counts.runCycle;
    case "intl": return r.counts.international;
    case "online": return r.counts.online;
    case "shops": return r.places.shops;
    case "rentals": return r.places.rentals;
    case "cafes": return r.places.cafes;
    case "sun": return r.sun?.dryDays ?? null;
    case "name": return r.d.name;
    default: return r.scores[k];
  }
}

const scoreColor = (v: number | null) => (v == null ? "#8a948d" : v >= 70 ? "#14693f" : v >= 55 ? "#5b8f2a" : v >= 40 ? "#b98a12" : "#a65a3a");

export function Explorer({ destinations: base }: { destinations: Destination[] }) {
  const destinations = useWithClimate(base);
  const { state, update } = useStore();
  const money = useMoney();
  const { ranked, benchmark } = useRanked(destinations);
  const [view, setView] = useState<View>("cards");
  const [sort, setSort] = useState<SortKey>("overall");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [q, setQ] = useState("");
  const [regions, setRegions] = useState<string[]>([]);
  const [show, setShow] = useState<Show>("all");
  const [hideRuledOut, setHideRuledOut] = useState(false);
  const [mins, setMins] = useState<Partial<Record<CategoryKey, number>>>({});
  const [sand, setSand] = useState<SandType[]>([]);
  const [englishOnly, setEnglishOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [minTemp, setMinTemp] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [weightsOpen, setWeightsOpen] = useState(false);

  const allRegions = useMemo(() => [...new Set(destinations.map((d) => d.region))], [destinations]);
  const priceCeil = useMemo(() => Math.ceil(Math.max(...destinations.map((d) => d.property?.pricePerSqmEur?.value ?? 0), 1000) / 500) * 500, [destinations]);

  const onSort = (k: SortKey) => {
    if (k === sort) setDir(dir === "asc" ? "desc" : "asc");
    else {
      setSort(k);
      setDir(ASC_FIRST.includes(k) ? "asc" : "desc");
    }
  };

  const rows = useMemo(() => {
    const text = q.trim().toLowerCase();
    const out = ranked.filter((r) => {
      const d = r.d;
      if (text && !`${d.name} ${d.region} ${d.country}`.toLowerCase().includes(text)) return false;
      if (regions.length && !regions.includes(d.region)) return false;
      if (show === "favourites" && !r.notes.favourite) return false;
      if (show === "shortlisted" && r.notes.status !== "shortlisted") return false;
      if (show === "visited" && !r.notes.visited) return false;
      if (show === "ruled-out" && r.notes.status !== "ruled-out") return false;
      if (hideRuledOut && show !== "ruled-out" && r.notes.status === "ruled-out") return false;
      // A minimum-score filter only removes destinations that have a score below it; unknowns stay visible.
      for (const [k, min] of Object.entries(mins) as [CategoryKey, number][]) {
        const v = r.scores[k];
        if (min > 0 && v != null && v < min) return false;
      }
      if (sand.length && !(d.beaches ?? []).some((b) => sand.includes(b.sand))) return false;
      if (englishOnly && r.counts.english === 0) return false;
      const price = d.property?.pricePerSqmEur?.value;
      if (maxPrice != null && price != null && price > maxPrice) return false;
      const t = d.climate?.monthly[state.month]?.tempDayC;
      if (minTemp != null && t != null && t < minTemp) return false;
      return true;
    });
    const mul = dir === "asc" ? 1 : -1;
    return out.sort((a, b) => {
      const va = sortValue(a, sort, state.month), vb = sortValue(b, sort, state.month);
      if (va == null && vb == null) return a.d.name.localeCompare(b.d.name);
      if (va == null) return 1; // unknowns always last, whichever direction
      if (vb == null) return -1;
      if (typeof va === "string" || typeof vb === "string") return String(va).localeCompare(String(vb)) * mul;
      return (va - vb) * mul || a.d.name.localeCompare(b.d.name);
    });
  }, [ranked, q, regions, show, hideRuledOut, mins, sand, englishOnly, maxPrice, minTemp, sort, dir, state.month]);

  const activeFilters = regions.length + Object.values(mins).filter((v) => (v ?? 0) > 0).length + sand.length + (englishOnly ? 1 : 0) + (maxPrice != null ? 1 : 0) + (minTemp != null ? 1 : 0) + (show !== "all" ? 1 : 0) + (hideRuledOut ? 1 : 0);
  const clear = () => {
    setRegions([]); setMins({}); setSand([]); setEnglishOnly(false); setMaxPrice(null); setMinTemp(null); setShow("all"); setHideRuledOut(false); setQ("");
  };
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const points: MapPoint[] = rows.map((r) => ({
    id: r.d.id,
    lat: r.d.lat,
    lon: r.d.lon,
    color: scoreColor(r.overall.score),
    label: r.overall.score == null ? "–" : String(r.overall.score),
    size: 30,
    popup: (
      <div className="min-w-44">
        <div className="text-sm font-semibold">{r.d.name}</div>
        <div className="text-xs text-muted-foreground">{r.d.region} · {r.d.country}</div>
        <div className="mt-1.5 text-xs">
          Overall {r.overall.score ?? "–"}/100 · {MONTHS[state.month]} {r.d.climate ? `${r.d.climate.monthly[state.month].tempDayC.toFixed(0)}°C` : "–"} · {money(r.d.property?.pricePerSqmEur?.value)}/m²
        </div>
        <a href={`/destinations/${r.d.id}`} className="mt-1.5 inline-block text-xs">Open profile →</a>
      </div>
    ),
  }));

  const filterPanel = (
    <div className="space-y-6 text-sm">
      <div>
        <p className="eyebrow mb-2">Region</p>
        <div className="flex flex-wrap gap-1.5">
          {allRegions.map((r) => (
            <button key={r} onClick={() => setRegions(toggle(regions, r))} aria-pressed={regions.includes(r)} className={cn("rounded-full border px-2.5 py-1 text-xs", regions.includes(r) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {r}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="eyebrow mb-2">My status</p>
        <NativeSelect value={show} onChange={(e) => setShow(e.target.value as Show)} className="w-full" aria-label="Status filter">
          <NativeSelectOption value="all">Everything</NativeSelectOption>
          <NativeSelectOption value="favourites">Favourites</NativeSelectOption>
          <NativeSelectOption value="shortlisted">Shortlisted</NativeSelectOption>
          <NativeSelectOption value="visited">Visited</NativeSelectOption>
          <NativeSelectOption value="ruled-out">Ruled out</NativeSelectOption>
        </NativeSelect>
        <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox checked={hideRuledOut} onCheckedChange={(v) => setHideRuledOut(!!v)} /> Hide destinations I have ruled out
        </label>
      </div>
      <div>
        <p className="eyebrow mb-2">Beaches nearby</p>
        <div className="flex flex-wrap gap-1.5">
          {SAND.map((s) => (
            <button key={s.key} onClick={() => setSand(toggle(sand, s.key))} aria-pressed={sand.includes(s.key)} className={cn("rounded-full border px-2.5 py-1 text-xs", sand.includes(s.key) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs">
        <Checkbox checked={englishOnly} onCheckedChange={(v) => setEnglishOnly(!!v)} /> Has a confirmed English-speaking club
      </label>
      <div>
        <div className="mb-2 flex justify-between text-xs">
          <span>Max. property price per m²</span>
          <span className="tnum text-muted-foreground">{maxPrice == null ? "any" : money(maxPrice)}</span>
        </div>
        <Slider aria-label="Maximum property price per square metre" min={1000} max={priceCeil} step={250} value={[maxPrice ?? priceCeil]} onValueChange={(v) => { const n = Array.isArray(v) ? v[0] : (v as number); setMaxPrice(n >= priceCeil ? null : n); }} />
      </div>
      <div>
        <div className="mb-2 flex justify-between text-xs">
          <span>Min. daytime temperature in {MONTHS_LONG[state.month]}</span>
          <span className="tnum text-muted-foreground">{minTemp == null ? "any" : `${minTemp}°C`}</span>
        </div>
        <Slider aria-label="Minimum daytime temperature" min={8} max={32} step={1} value={[minTemp ?? 8]} onValueChange={(v) => { const n = Array.isArray(v) ? v[0] : (v as number); setMinTemp(n <= 8 ? null : n); }} />
      </div>
      <div>
        <p className="eyebrow mb-3">Minimum score by category</p>
        <div className="space-y-3">
          {CATEGORIES.map((c) => (
            <div key={c.key}>
              <div className="mb-1.5 flex justify-between text-xs">
                <span>{c.label}</span>
                <span className="tnum text-muted-foreground">{mins[c.key] ? `≥ ${mins[c.key]}` : "any"}</span>
              </div>
              <Slider aria-label={`Minimum ${c.label} score`} min={0} max={10} step={1} value={[mins[c.key] ?? 0]} onValueChange={(v) => setMins({ ...mins, [c.key]: Array.isArray(v) ? v[0] : (v as number) })} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Destinations with no data for a category are kept, not filtered out.</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      <section className="grid gap-6 pt-10 pb-8 md:grid-cols-[1.4fr_1fr] md:items-end md:pt-16">
        <div>
          <p className="eyebrow">Southern Europe · {destinations.length} destinations · benchmarked against Palma</p>
          <h1 className="mt-3 max-w-2xl text-4xl leading-[1.05] font-semibold sm:text-5xl">Where to ride, run and live in the sun.</h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
          Rankings follow the weights you set. Climate is measured, prices are sourced or marked as estimates, and sporting ratings are editorial opinions you can overrule with your own. Anything unknown is left out of a score rather than counted against a town.
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[var(--hairline)] bg-card p-5">
            <RankingPanel />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-40 flex-1 sm:max-w-56">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search towns" aria-label="Search destinations" className="pl-8" />
            </div>
            <Button variant="outline" className="lg:hidden" onClick={() => setWeightsOpen(true)}>
              <SlidersHorizontal /> Priorities
            </Button>
            <Button variant="outline" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal /> Filters
              {activeFilters > 0 && <span className="tnum rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{activeFilters}</span>}
            </Button>
            <NativeSelect value={state.month} onChange={(e) => update({ month: Number(e.target.value) })} aria-label="Month for temperatures">
              {MONTHS_LONG.map((m, i) => (
                <NativeSelectOption key={m} value={i}>{m}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect value={sort} onChange={(e) => onSort(e.target.value as SortKey)} aria-label="Sort by">
              {SORTS.map((s) => (
                <NativeSelectOption key={s.key} value={s.key}>Sort: {s.label}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Button variant="outline" onClick={() => setDir(dir === "asc" ? "desc" : "asc")} aria-label="Reverse sort order">
              {dir === "desc" ? "High → low" : "Low → high"}
            </Button>
            <div className="ml-auto inline-flex rounded-lg border bg-card p-0.5" role="group" aria-label="View">
              {([["cards", LayoutGrid, "Cards"], ["table", Table2, "Table"], ["map", MapIcon, "Map"]] as const).map(([v, Icon, label]) => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <Icon className="size-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              {rows.length} of {destinations.length} destinations
            </span>
            {activeFilters > 0 || q ? (
              <button onClick={clear} className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 hover:text-foreground">
                <X className="size-3" /> Clear filters
              </button>
            ) : null}
            <span className="ml-auto hidden sm:inline">The tick on each bar marks Palma.</span>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">
              Nothing matches these filters. <button onClick={clear} className="underline">Clear them</button> to see every destination.
            </div>
          ) : view === "cards" ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((r) => (
                <DestinationCard key={r.d.id} r={r} bench={benchmark} />
              ))}
            </div>
          ) : view === "table" ? (
            <DestinationTable rows={rows} sort={sort} dir={dir} onSort={onSort} />
          ) : (
            <div>
              <Map points={points} fitKey={rows.map((r) => r.d.id).join(",")} className="h-[70vh] w-full" />
              <p className="mt-2 text-xs text-muted-foreground">
                Pins show the overall score under your current weights. For beaches, shops, clubs and climbs see the <Link href="/map" className="underline">full map</Link>.
              </p>
            </div>
          )}
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-sm">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>{rows.length} destinations match.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-8">{filterPanel}</div>
        </SheetContent>
      </Sheet>
      <Sheet open={weightsOpen} onOpenChange={setWeightsOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-sm">
          <SheetHeader>
            <SheetTitle>Priorities</SheetTitle>
            <SheetDescription>Rankings update as you move the sliders.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-8"><RankingPanel /></div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
