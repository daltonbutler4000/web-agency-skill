import { BadgeCheck, CircleDashed, CircleHelp, ExternalLink, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DataStatus } from "@/lib/types";

const STYLE: Record<DataStatus, { label: string; cls: string; Icon: typeof BadgeCheck; title: string }> = {
  verified: { label: "Verified", cls: "text-[var(--lime-ink)] bg-accent", Icon: BadgeCheck, title: "Taken from the linked source on the date shown" },
  estimate: { label: "Estimate", cls: "text-amber-800 bg-amber-100 dark:text-amber-200 dark:bg-amber-950/60", Icon: CircleDashed, title: "Derived, second-hand, older or wider-area figure — treat as approximate" },
  subjective: { label: "Subjective", cls: "text-sky-800 bg-sky-100 dark:text-sky-200 dark:bg-sky-950/60", Icon: PenLine, title: "An editorial judgement, not a measured fact" },
  missing: { label: "No data yet", cls: "text-muted-foreground bg-muted", Icon: CircleHelp, title: "Not researched or not found — not counted against the destination" },
};

export function StatusBadge({ status, className }: { status: DataStatus; className?: string }) {
  const s = STYLE[status];
  return (
    <span title={s.title} className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] leading-none font-medium whitespace-nowrap", s.cls, className)}>
      <s.Icon className="size-3" aria-hidden />
      {s.label}
    </span>
  );
}

export const fmtDate = (iso?: string | null) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null);

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
};

/** Small "source ↗ · checked 30 Nov 2026" line. Renders "no source" when there is none. */
export function SourceLink({ url, verified, label, className }: { url?: string | null; verified?: string | null; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] text-muted-foreground", className)}>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline decoration-dotted underline-offset-2 hover:text-foreground">
          {label ?? host(url)}
          <ExternalLink className="size-2.5" aria-hidden />
        </a>
      ) : (
        <span className="italic">no source recorded</span>
      )}
      {url && verified && <span>· checked {fmtDate(verified)}</span>}
    </span>
  );
}
