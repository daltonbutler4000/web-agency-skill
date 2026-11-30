"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Heart, Plus } from "lucide-react";
import type { Ranked } from "@/hooks/use-ranked";
import { MONTHS } from "@/lib/scoring";
import { BENCHMARK_ID, useMoney, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { SortKey } from "./explorer";

const COLS: { key: SortKey; label: string; title?: string }[] = [
  { key: "overall", label: "Overall" },
  { key: "cycling", label: "Cycling" },
  { key: "running", label: "Running" },
  { key: "community", label: "Community" },
  { key: "weather", label: "Weather" },
  { key: "beaches", label: "Beach" },
  { key: "affordability", label: "Afford." },
  { key: "townLife", label: "Town life" },
  { key: "temp", label: "Temp" },
  { key: "price", label: "Buy /m²" },
  { key: "rent", label: "Rent /m²" },
  { key: "clubs", label: "Clubs", title: "Sourced running and cycling clubs" },
  { key: "intl", label: "Intl", title: "International or confirmed English-speaking clubs" },
];

/** Score cell: number plus a faint bar so a column can be scanned. */
function Cell({ v, max = 10 }: { v: number | null; max?: number }) {
  if (v == null) return <span className="text-muted-foreground">–</span>;
  return (
    <span className="relative inline-block w-12 text-right">
      <span className="absolute inset-y-0.5 left-0 rounded-sm bg-[var(--lime)]/35" style={{ width: `${(v / max) * 100}%` }} />
      <span className="tnum relative pr-1">{max === 100 ? v : v.toFixed(1)}</span>
    </span>
  );
}

export function DestinationTable({ rows, sort, dir, onSort }: { rows: Ranked[]; sort: SortKey; dir: "asc" | "desc"; onSort: (k: SortKey) => void }) {
  const { state, setNotes, toggleCompare, slotOf } = useStore();
  const money = useMoney();
  const th = (k: SortKey, label: string, title?: string, left?: boolean) => (
    <th key={k} scope="col" title={title} aria-sort={sort === k ? (dir === "asc" ? "ascending" : "descending") : "none"} className={cn("px-2 py-2.5 font-medium whitespace-nowrap", left ? "text-left" : "text-right")}>
      <button onClick={() => onSort(k)} className={cn("inline-flex items-center gap-0.5 hover:text-foreground", sort === k && "text-foreground")}>
        {k === "temp" ? `${MONTHS[state.month]} °C` : label}
        {sort === k && (dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  );
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-card">
      <table className="w-full min-w-[1100px] text-sm">
        <thead className="border-b border-[var(--hairline)] text-xs text-muted-foreground">
          <tr>
            <th className="w-8" />
            {th("name", "Destination", undefined, true)}
            {COLS.map((c) => th(c.key, c.label, c.title))}
            <th className="px-2 text-right font-medium">Compare</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const m = r.d.climate?.monthly[state.month];
            const slot = slotOf(r.d.id);
            return (
              <tr key={r.d.id} className={cn("border-b border-[var(--hairline)] last:border-0 hover:bg-muted/50", r.notes.status === "ruled-out" && "opacity-50")}>
                <td className="pl-3">
                  <button onClick={() => setNotes(r.d.id, { favourite: !r.notes.favourite })} aria-pressed={r.notes.favourite} aria-label={`Favourite ${r.d.name}`} className={r.notes.favourite ? "text-rose-500" : "text-muted-foreground/50 hover:text-foreground"}>
                    <Heart className={cn("size-4", r.notes.favourite && "fill-current")} />
                  </button>
                </td>
                <td className="px-2 py-2.5">
                  <Link href={`/destinations/${r.d.id}`} className="font-medium hover:underline">
                    {r.d.name}
                  </Link>
                  <span className="ml-2 text-xs text-muted-foreground">{r.d.region}</span>
                </td>
                <td className="px-2 text-right font-semibold"><Cell v={r.overall.score} max={100} /></td>
                <td className="px-2 text-right"><Cell v={r.scores.cycling} /></td>
                <td className="px-2 text-right"><Cell v={r.scores.running} /></td>
                <td className="px-2 text-right"><Cell v={r.scores.community} /></td>
                <td className="px-2 text-right"><Cell v={r.weather} /></td>
                <td className="px-2 text-right"><Cell v={r.scores.beaches} /></td>
                <td className="px-2 text-right"><Cell v={r.affordability} /></td>
                <td className="px-2 text-right"><Cell v={r.scores.townLife} /></td>
                <td className="tnum px-2 text-right">{m ? `${m.tempDayC.toFixed(0)}°` : "–"}</td>
                <td className="tnum px-2 text-right">{money(r.d.property?.pricePerSqmEur?.value)}</td>
                <td className="tnum px-2 text-right">{money(r.d.property?.rentPerSqmEur?.value, { digits: 1 })}</td>
                <td className="tnum px-2 text-right">{r.counts.runCycle}</td>
                <td className="tnum px-2 text-right">{r.counts.international}</td>
                <td className="px-2 text-right">
                  <button
                    onClick={() => toggleCompare(r.d.id)}
                    disabled={r.d.id === BENCHMARK_ID}
                    aria-pressed={slot != null}
                    aria-label={`Compare ${r.d.name}`}
                    className={cn("inline-grid size-6 place-items-center rounded-full border", slot != null ? "border-transparent text-white" : "text-muted-foreground hover:text-foreground")}
                    style={slot != null ? { background: `var(--series-${slot})` } : undefined}
                  >
                    {slot != null ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
