import { cn } from "@/lib/utils";

/** Overall score, 0–100, as a ring. Null renders a dashed "no data" ring. */
export function ScoreRing({ value, size = 56, className, onPhoto }: { value: number | null; size?: number; className?: string; onPhoto?: boolean }) {
  const r = (size - 7) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }} role="img" aria-label={value == null ? "No overall score yet" : `Overall score ${value} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill={onPhoto ? "rgb(10 20 15 / 0.55)" : "none"} stroke={onPhoto ? "rgb(255 255 255 / 0.25)" : "var(--border)"} strokeWidth={3.5} strokeDasharray={value == null ? "3 4" : undefined} />
        {value != null && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--lime)" strokeWidth={3.5} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />}
      </svg>
      <span className={cn("tnum absolute inset-0 grid place-items-center font-semibold", onPhoto ? "text-white" : "text-foreground")} style={{ fontSize: size * 0.34 }}>
        {value ?? "–"}
      </span>
    </div>
  );
}

/** One category score, 0–10, as a thin bar with an optional benchmark tick. */
export function ScoreBar({ label, value, benchmark, className, color }: { label: string; value: number | null; benchmark?: number | null; className?: string; color?: string }) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs", className)}>
      <span className="truncate text-muted-foreground">{label}</span>
      <span className={cn("tnum font-medium", value == null && "font-normal text-muted-foreground")}>{value == null ? "no data" : value.toFixed(1)}</span>
      <div className="relative col-span-2 h-1 rounded-full bg-muted">
        {value != null && <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 10}%`, background: color ?? "var(--ring)" }} />}
        {benchmark != null && <div title={`Palma: ${benchmark.toFixed(1)}`} className="absolute -top-0.5 h-2 w-0.5 rounded-full bg-foreground/60" style={{ left: `calc(${benchmark * 10}% - 1px)` }} />}
      </div>
    </div>
  );
}

export function Delta({ value, unit = "", invert, digits = 1 }: { value: number | null; unit?: string; invert?: boolean; digits?: number }) {
  if (value == null) return null;
  if (Math.abs(value) < 0.05) return <span className="text-[11px] text-muted-foreground">same as Palma</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={cn("tnum text-[11px]", good ? "text-[var(--lime-ink)]" : "text-muted-foreground")}>
      {value > 0 ? "+" : "−"}
      {Math.abs(value).toFixed(digits)}
      {unit} vs Palma
    </span>
  );
}
