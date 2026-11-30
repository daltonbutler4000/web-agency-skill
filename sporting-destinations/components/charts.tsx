"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Table2 } from "lucide-react";
import { MONTHS } from "@/lib/scoring";
import type { MonthClimate } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface Series {
  id: string;
  name: string;
  /** CSS colour, normally var(--series-n). The colour belongs to the destination, not its position. */
  color: string;
  monthly?: MonthClimate[] | null;
}

type Metric = Exclude<keyof Omit<MonthClimate, "month">, "sunnyDays">;

const axis = { tick: { fill: "var(--muted-foreground)", fontSize: 11 }, axisLine: false, tickLine: false } as const;

function TooltipBox({ active, payload, label, unit, digits }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; unit: string; digits: number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-medium">{label}</div>
      {[...payload].sort((a, b) => b.value - a.value).map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="tnum ml-auto pl-3 font-medium">
            {p.value.toFixed(digits)}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Legend({ series, className }: { series: Series[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs", className)}>
      {series.map((s) => (
        <span key={s.id} className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full" style={{ background: s.color }} />
          {s.name}
          {!s.monthly && <span className="text-muted-foreground">(no data)</span>}
        </span>
      ))}
    </div>
  );
}

/** One climate metric, one line per destination, one y-axis. A data table sits behind the toggle. */
export function ClimateChart({ title, subtitle, metric, unit, digits = 1, series, zeroBased, height = 220 }: { title: string; subtitle?: string; metric: Metric; unit: string; digits?: number; series: Series[]; zeroBased?: boolean; height?: number }) {
  const [table, setTable] = useState(false);
  const withData = series.filter((s) => s.monthly);
  const data = MONTHS.map((m, i) => ({ month: m, ...Object.fromEntries(withData.map((s) => [s.id, s.monthly![i][metric]])) }));
  return (
    <figure className="rounded-2xl border border-[var(--hairline)] bg-card p-4 sm:p-5">
      <figcaption className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <button onClick={() => setTable(!table)} aria-pressed={table} className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground">
          <Table2 className="size-3" /> {table ? "Chart" : "Table"}
        </button>
      </figcaption>
      {withData.length === 0 ? (
        <div className="grid place-items-center text-xs text-muted-foreground" style={{ height }}>No climate data loaded yet.</div>
      ) : table ? (
        <div className="overflow-x-auto" style={{ minHeight: height }}>
          <table className="tnum w-full text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-2 text-left font-medium">{unit.trim() || "value"}</th>
                {MONTHS.map((m) => <th key={m} className="px-1 text-right font-medium">{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {withData.map((s) => (
                <tr key={s.id} className="border-t border-[var(--hairline)]">
                  <th className="py-1.5 pr-2 text-left font-medium whitespace-nowrap">
                    <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </th>
                  {s.monthly!.map((m) => <td key={m.month} className="px-1 text-right">{m[metric].toFixed(digits)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="month" {...axis} interval={0} />
              <YAxis {...axis} domain={zeroBased ? [0, "auto"] : ["auto", "auto"]} tickFormatter={(v) => `${v}`} width={48} />
              <Tooltip content={<TooltipBox unit={unit} digits={digits} />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
              {withData.map((s) => (
                <Line key={s.id} type="monotone" dataKey={s.id} name={s.name} stroke={s.color} strokeWidth={s.id === "palma" ? 2.5 : 2} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </figure>
  );
}

/** One horizontal bar per destination, in the destination's own colour, value written at the bar end. */
export function ValueBars({ title, subtitle, rows, format, height }: { title: string; subtitle?: string; rows: { id: string; name: string; color: string; value: number | null; note?: string }[]; format: (v: number) => string; height?: number }) {
  const data = rows.filter((r) => r.value != null);
  const missing = rows.filter((r) => r.value == null);
  return (
    <figure className="rounded-2xl border border-[var(--hairline)] bg-card p-4 sm:p-5">
      <figcaption className="mb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </figcaption>
      {data.length > 0 && (
        <div style={{ height: height ?? data.length * 34 + 10 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={8}>
              <XAxis type="number" hide domain={[0, "dataMax"]} />
              <YAxis type="category" dataKey="name" width={118} {...axis} tick={{ fill: "var(--foreground)", fontSize: 12 }} />
              <Tooltip cursor={{ fill: "var(--muted)" }} content={({ active, payload }) => (active && payload?.[0] ? <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg"><span className="font-medium">{payload[0].payload.name}</span> · {format(payload[0].value as number)}{payload[0].payload.note ? <div className="text-muted-foreground">{payload[0].payload.note}</div> : null}</div> : null)} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false} barSize={14}>
                {data.map((r) => <Cell key={r.id} fill={r.color} />)}
                <LabelList dataKey="value" position="right" formatter={(v) => format(Number(v))} style={{ fill: "var(--foreground)", fontSize: 12, fontVariantNumeric: "tabular-nums" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {missing.length > 0 && <p className="mt-2 text-xs text-muted-foreground">No data yet: {missing.map((m) => m.name).join(", ")}.</p>}
    </figure>
  );
}
