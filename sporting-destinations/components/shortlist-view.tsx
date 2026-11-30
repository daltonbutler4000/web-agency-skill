"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, ExternalLink, Upload } from "lucide-react";
import type { Destination } from "@/lib/types";
import { useWithClimate } from "@/lib/climate";
import { useMoney, useStore } from "@/lib/store";
import { useRanked, type Ranked } from "@/hooks/use-ranked";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DestinationPhoto } from "@/components/destination-photo";
import { StatusButtons } from "@/components/research-panel";
import { ScoreRing } from "@/components/score";

function Row({ r }: { r: Ranked }) {
  const money = useMoney();
  const n = r.notes;
  const rated = Object.keys(n.myRatings).length;
  return (
    <article className="grid gap-4 rounded-2xl border border-[var(--hairline)] bg-card p-3 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-center">
      <Link href={`/destinations/${r.d.id}`}><DestinationPhoto photo={r.d.photo} name={r.d.name} showCredit={false} className="aspect-[16/10] rounded-xl" /></Link>
      <div className="min-w-0 space-y-2">
        <div>
          <Link href={`/destinations/${r.d.id}`} className="text-lg font-semibold hover:underline">{r.d.name}</Link>
          <span className="ml-2 text-xs text-muted-foreground">{r.d.region} · {r.d.country}{r.rank ? ` · #${r.rank}` : ""}</span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>{money(r.d.property?.pricePerSqmEur?.value)}/m²</span>
          {n.visited && <span>Visited{n.visitedWhen ? ` ${n.visitedWhen}` : ""}</span>}
          {rated > 0 && <span>{rated} of my own ratings</span>}
          {n.properties.length > 0 && <span>{n.properties.length} saved listing{n.properties.length > 1 ? "s" : ""}</span>}
          {n.clubs.length > 0 && <span>{n.clubs.length} club{n.clubs.length > 1 ? "s" : ""} added</span>}
        </div>
        {n.notes ? <p className="line-clamp-3 text-sm leading-relaxed whitespace-pre-line">{n.notes}</p> : <p className="text-xs text-muted-foreground italic">No notes yet — <Link href={`/destinations/${r.d.id}#research`} className="underline">add some</Link>.</p>}
        {n.properties.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {n.properties.map((p) => <li key={p.id}><a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{p.label}{p.priceEur != null ? ` · ${money(p.priceEur)}` : ""} <ExternalLink className="size-3" /></a></li>)}
          </ul>
        )}
        <StatusButtons id={r.d.id} />
      </div>
      <ScoreRing value={r.overall.score} size={60} className="justify-self-end max-sm:hidden" />
    </article>
  );
}

function Group({ title, hint, rows }: { title: string; hint: string; rows: Ranked[] }) {
  return (
    <section className="border-t border-[var(--hairline)] py-10">
      <h2 className="mb-1 flex items-baseline gap-2 text-xl font-semibold">{title}<span className="tnum text-sm font-normal text-muted-foreground">{rows.length}</span></h2>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{hint}</p> : <div className="mt-4 space-y-3">{rows.map((r) => <Row key={r.d.id} r={r} />)}</div>}
    </section>
  );
}

export function ShortlistView({ destinations: base }: { destinations: Destination[] }) {
  const destinations = useWithClimate(base);
  const { ranked } = useRanked(destinations);
  const { state, update, importState } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const byScore = [...ranked].sort((a, b) => (b.overall.score ?? -1) - (a.overall.score ?? -1));
  const short = byScore.filter((r) => r.notes.status === "shortlisted");
  const favs = byScore.filter((r) => r.notes.favourite && r.notes.status !== "shortlisted");
  const out = byScore.filter((r) => r.notes.status === "ruled-out");
  const other = byScore.filter((r) => !r.notes.favourite && r.notes.status === "none" && (r.notes.visited || r.notes.notes || r.notes.properties.length || r.notes.clubs.length || Object.keys(r.notes.myRatings).length));

  const exportJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    a.download = `sol-and-sport-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
      <section className="pt-10 pb-8 md:pt-14">
        <p className="eyebrow">Shortlist</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">My research so far</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Favourites, the shortlist, places ruled out, notes, ratings and saved listings. All of it lives in this browser only — export a backup before clearing site data or switching device.</p>
      </section>
      <Group title="Shortlisted" hint="Nothing shortlisted yet. Use the star on any destination." rows={short} />
      <Group title="Favourites" hint="No other favourites. Use the heart on any destination." rows={favs} />
      <Group title="Notes, visits and ratings elsewhere" hint="Destinations you have visited, rated or written about will appear here." rows={other} />
      <Group title="Ruled out" hint="Nothing ruled out." rows={out} />

      <section className="grid gap-8 border-t border-[var(--hairline)] py-10 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-semibold">Backup</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportJson}><Download /> Export my data</Button>
            <Button variant="outline" onClick={() => file.current?.click()}><Upload /> Import a backup</Button>
            <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setMsg(importState(await f.text()) ? "Backup imported." : "That file could not be read."); e.target.value = ""; }} />
          </div>
          {msg && <p className="mt-2 text-xs text-muted-foreground" role="status">{msg}</p>}
        </div>
        <div>
          <h2 className="mb-3 text-xl font-semibold">Currency</h2>
          <Label htmlFor="rate" className="text-sm font-normal">Pounds per euro, used when prices are shown in GBP</Label>
          <Input id="rate" type="number" step="0.01" min="0.5" max="1.5" className="tnum mt-2 w-28" value={state.gbpPerEur} onChange={(e) => { const v = Number(e.target.value); if (v > 0) update({ gbpPerEur: v }); }} />
          <p className="mt-2 text-xs text-muted-foreground">An illustrative rate, not a live one. At this rate £180,000 is about €{Math.round(180000 / state.gbpPerEur).toLocaleString("en-GB")}.</p>
        </div>
      </section>
    </div>
  );
}
