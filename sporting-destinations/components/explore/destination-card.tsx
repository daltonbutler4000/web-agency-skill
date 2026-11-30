"use client";

import Link from "next/link";
import { ArrowUpRight, Check, GitCompareArrows, Heart, Plus, Star, X } from "lucide-react";
import type { Ranked } from "@/hooks/use-ranked";
import { MONTHS } from "@/lib/scoring";
import { BENCHMARK_ID, MAX_COMPARE, useMoney, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DestinationPhoto } from "@/components/destination-photo";
import { ScoreBar, ScoreRing } from "@/components/score";

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="tnum truncate text-sm font-semibold">{value}</div>
      <div className="truncate text-[10.5px] leading-tight text-muted-foreground">{label}</div>
      {sub && <div className="truncate text-[10px] leading-tight text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function DestinationCard({ r, bench }: { r: Ranked; bench: Ranked | null }) {
  const { state, setNotes, toggleCompare, slotOf, compareIds } = useStore();
  const money = useMoney();
  const { d, scores } = r;
  const m = d.climate?.monthly[state.month];
  const slot = slotOf(d.id);
  const isBench = d.id === BENCHMARK_ID;
  const full = compareIds.length >= MAX_COMPARE && slot == null;
  const ruledOut = r.notes.status === "ruled-out";
  const b = isBench ? null : bench?.scores;
  const price = d.property?.pricePerSqmEur;

  return (
    <article className={cn("group flex flex-col overflow-hidden rounded-2xl border border-[var(--hairline)] bg-card transition-shadow hover:shadow-[0_12px_40px_-18px_rgb(23_63_45/0.35)]", ruledOut && "opacity-55")}>
      <Link href={`/destinations/${d.id}`} className="relative block">
        <DestinationPhoto photo={d.photo} name={d.name} className="aspect-[3/2]" showCredit={false} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/25" />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {r.rank != null && <span className="tnum rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#173f2d]">#{r.rank}</span>}
          {isBench && <span className="rounded-full bg-[var(--lime)] px-2 py-0.5 text-[11px] font-semibold text-[#1c2a08]">Benchmark</span>}
          {r.notes.status === "shortlisted" && <span className="rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#173f2d]">Shortlisted</span>}
          {ruledOut && <span className="rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">Ruled out</span>}
          {r.notes.visited && <span className="rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">Visited</span>}
        </div>
        <div className="absolute right-3 bottom-3 left-4 flex items-end justify-between gap-3">
          <div className="min-w-0 text-white">
            <h3 className="truncate text-xl leading-tight font-semibold">{d.name}</h3>
            <p className="truncate text-xs text-white/80">
              {d.region} · {d.country}
            </p>
          </div>
          <ScoreRing value={r.overall.score} onPhoto size={54} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="grid grid-cols-2 gap-x-2 gap-y-3 border-b border-[var(--hairline)] pb-3">
          <Stat label={`${MONTHS[state.month]} daytime`} value={m ? `${m.tempDayC.toFixed(0)}°C` : "—"} sub={m ? `${m.tempNightC.toFixed(0)}° at night` : "no data"} />
          <Stat label="per m² to buy" value={money(price?.value)} sub={price ? (price.status === "verified" ? "verified" : "estimate") : "no data"} />
          <Stat label="run & cycle clubs" value={r.counts.runCycle} sub={`${r.counts.online} online groups`} />
          <Stat label="international" value={r.counts.international} sub={`${r.counts.english} English confirmed`} />
        </div>
        <div className="-mt-1 grid grid-cols-3 gap-2 border-b border-[var(--hairline)] pb-3">
          <Stat label="sports shops" value={r.places.shops} sub="bike, run, outdoor" />
          <Stat label="bike hire shops" value={r.places.rentals} />
          <Stat label="cycling cafés" value={r.places.cafes} />
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-2.5">
          <ScoreBar label="Road cycling" value={scores.cycling} benchmark={b?.cycling} />
          <ScoreBar label="Running" value={scores.running} benchmark={b?.running} />
          <ScoreBar label="Hiking" value={scores.hiking} benchmark={b?.hiking} />
          <ScoreBar label="Swimming" value={scores.swimming} benchmark={b?.swimming} />
          <ScoreBar label="Sporting community" value={scores.community} benchmark={b?.community} />
          <ScoreBar label="Weather" value={r.weather} benchmark={bench && !isBench ? bench.weather : null} />
          <ScoreBar label="Beach quality" value={scores.beaches} benchmark={b?.beaches} />
          <ScoreBar label="Affordability" value={r.affordability} benchmark={bench && !isBench ? bench.affordability : null} />
          <ScoreBar label="Year-round town life" value={scores.townLife} benchmark={b?.townLife} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs" title="Days with sunshine for at least 60% of daylight, 2015–2024 average (modelled). Hours shown where day counts are not loaded yet.">
            <span className="truncate text-muted-foreground">{r.sun?.sunnyDays != null || !r.sun ? "Sunny days a year" : "Sunshine a year"}</span>
            <span className={cn("tnum font-medium", !r.sun && "font-normal text-muted-foreground")}>{!r.sun ? "no data" : r.sun.sunnyDays != null ? r.sun.sunnyDays : `${r.sun.hours.toLocaleString("en-GB")} h`}</span>
            <div className="relative col-span-2 h-1 rounded-full bg-muted">{r.sun && <div className="absolute inset-y-0 left-0 rounded-full bg-[#e0a82e]" style={{ width: `${Math.min(100, r.sun.sunnyDays != null ? (r.sun.sunnyDays / 365) * 100 : (r.sun.hours / 4400) * 100)}%` }} />}</div>
          </div>
        </div>
        {r.why.text && <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{r.why.text}</p>}
        <div className="mt-auto flex items-center gap-1.5 pt-1">
          <button
            onClick={() => setNotes(d.id, { favourite: !r.notes.favourite })}
            aria-pressed={r.notes.favourite}
            title="Favourite"
            className={cn("grid size-8 place-items-center rounded-full border transition-colors", r.notes.favourite ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300" : "text-muted-foreground hover:text-foreground")}
          >
            <Heart className={cn("size-4", r.notes.favourite && "fill-current")} />
            <span className="sr-only">Favourite {d.name}</span>
          </button>
          <button
            onClick={() => setNotes(d.id, { status: r.notes.status === "shortlisted" ? "none" : "shortlisted" })}
            aria-pressed={r.notes.status === "shortlisted"}
            title="Shortlist"
            className={cn("grid size-8 place-items-center rounded-full border transition-colors", r.notes.status === "shortlisted" ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <Star className={cn("size-4", r.notes.status === "shortlisted" && "fill-current")} />
            <span className="sr-only">Shortlist {d.name}</span>
          </button>
          <button
            onClick={() => setNotes(d.id, { status: ruledOut ? "none" : "ruled-out" })}
            aria-pressed={ruledOut}
            title={ruledOut ? "Restore" : "Rule out"}
            className={cn("grid size-8 place-items-center rounded-full border transition-colors", ruledOut ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
          >
            <X className="size-4" />
            <span className="sr-only">Rule out {d.name}</span>
          </button>
          <button
            onClick={() => toggleCompare(d.id)}
            disabled={isBench || full}
            aria-pressed={slot != null}
            title={isBench ? "Palma is always in the comparison" : full ? `Comparison is full (${MAX_COMPARE})` : "Add to comparison"}
            className={cn("ml-auto inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:opacity-60", slot != null ? "border-transparent text-white" : "text-muted-foreground hover:text-foreground")}
            style={slot != null ? { background: `var(--series-${slot})` } : undefined}
          >
            {slot != null ? <Check className="size-3.5" /> : isBench ? <GitCompareArrows className="size-3.5" /> : <Plus className="size-3.5" />}
            {isBench ? "Reference" : slot != null ? "Comparing" : "Compare"}
          </button>
          <Link href={`/destinations/${d.id}`} className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-accent">
            Profile <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
