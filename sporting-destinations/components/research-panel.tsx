"use client";

import { useState } from "react";
import { ExternalLink, Heart, Plus, Star, Trash2, X } from "lucide-react";
import type { RatingKey } from "@/lib/types";
import { newId, useMoney, useStore, type Status } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";

const RATINGS: { key: RatingKey; label: string }[] = [
  { key: "cycling", label: "Road cycling" },
  { key: "running", label: "Running" },
  { key: "hiking", label: "Hiking" },
  { key: "swimming", label: "Swimming" },
  { key: "community", label: "Sporting community" },
  { key: "beach", label: "Beaches" },
  { key: "townLife", label: "Town life" },
  { key: "accessibility", label: "Accessibility" },
  { key: "transport", label: "Public transport" },
  { key: "withinHour", label: "Within an hour" },
];

/** Favourite / shortlist / rule-out buttons, reused on the profile hero and the shortlist. */
export function StatusButtons({ id, className }: { id: string; className?: string }) {
  const { notes, setNotes } = useStore();
  const n = notes(id);
  const setStatus = (s: Status) => setNotes(id, { status: n.status === s ? "none" : s });
  const base = "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors";
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <button onClick={() => setNotes(id, { favourite: !n.favourite })} aria-pressed={n.favourite} className={cn(base, n.favourite ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200" : "bg-card text-muted-foreground hover:text-foreground")}>
        <Heart className={cn("size-3.5", n.favourite && "fill-current")} /> Favourite
      </button>
      <button onClick={() => setStatus("shortlisted")} aria-pressed={n.status === "shortlisted"} className={cn(base, n.status === "shortlisted" ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}>
        <Star className={cn("size-3.5", n.status === "shortlisted" && "fill-current")} /> Shortlist
      </button>
      <button onClick={() => setStatus("ruled-out")} aria-pressed={n.status === "ruled-out"} className={cn(base, n.status === "ruled-out" ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground")}>
        <X className="size-3.5" /> Rule out
      </button>
    </div>
  );
}

/** My notes, visit record, own ratings and saved property links for one destination. */
export function ResearchPanel({ id, editorial }: { id: string; editorial?: Partial<Record<RatingKey, number | null>> }) {
  const { notes, setNotes, setMyRating } = useStore();
  const money = useMoney();
  const n = notes(id);
  const [p, setP] = useState({ url: "", label: "", price: "", note: "", lat: "", lon: "" });
  const num = (s: string) => (s.trim() && !Number.isNaN(Number(s)) ? Number(s) : null);
  const addProperty = () => {
    if (!/^https?:\/\//.test(p.url.trim())) return;
    setNotes(id, { properties: [...n.properties, { id: newId(), url: p.url.trim(), label: p.label.trim() || "Listing", priceEur: num(p.price), note: p.note.trim(), lat: num(p.lat), lon: num(p.lon), added: new Date().toISOString().slice(0, 10) }] });
    setP({ url: "", label: "", price: "", note: "", lat: "", lon: "" });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor={`notes-${id}`}>My notes</Label>
          <Textarea id={`notes-${id}`} rows={7} value={n.notes} onChange={(e) => setNotes(id, { notes: e.target.value })} placeholder="Impressions, questions to answer, people to contact…" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={n.visited} onCheckedChange={(v) => setNotes(id, { visited: !!v })} /> I have visited</label>
          {n.visited && <Input value={n.visitedWhen} onChange={(e) => setNotes(id, { visitedWhen: e.target.value })} placeholder="When? e.g. March 2025" aria-label="When I visited" className="max-w-56" />}
        </div>
        <div>
          <p className="mb-3 text-sm font-medium">My own ratings</p>
          <div className="space-y-3.5">
            {RATINGS.map((r) => {
              const mine = n.myRatings[r.key];
              const ed = editorial?.[r.key];
              return (
                <div key={r.key}>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span>{r.label}</span>
                    <span className="tnum text-muted-foreground">
                      {mine != null ? <><span className="font-medium text-foreground">{mine}</span> mine</> : "not rated"}
                      {ed != null && <> · editorial {ed}</>}
                      {mine != null && <button onClick={() => setMyRating(id, r.key, null)} className="ml-2 underline">clear</button>}
                    </span>
                  </div>
                  <Slider aria-label={`My ${r.label} rating`} min={0} max={10} step={1} value={[mine ?? ed ?? 5]} onValueChange={(v) => setMyRating(id, r.key, Array.isArray(v) ? v[0] : (v as number))} className={cn(mine == null && "opacity-50")} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm font-medium">Property listings I have saved</p>
        {n.properties.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">Nothing saved yet. Paste a listing link below to keep it with this destination.</p>
        ) : (
          <ul className="space-y-2">
            {n.properties.map((x) => (
              <li key={x.id} className="flex items-start gap-3 rounded-xl border border-[var(--hairline)] bg-card p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">{x.label} <ExternalLink className="size-3" /></a>
                  <div className="tnum text-xs text-muted-foreground">{x.priceEur != null ? money(x.priceEur) + " · " : ""}saved {x.added}{x.lat != null && x.lon != null ? " · on map" : ""}</div>
                  {x.note && <p className="mt-1 text-xs">{x.note}</p>}
                </div>
                <Button variant="ghost" size="icon-sm" aria-label="Remove listing" onClick={() => setNotes(id, { properties: n.properties.filter((y) => y.id !== x.id) })}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Input className="sm:col-span-2" type="url" placeholder="https://… listing link" aria-label="Listing URL" value={p.url} onChange={(e) => setP({ ...p, url: e.target.value })} />
          <Input placeholder="Label, e.g. 2-bed near the port" aria-label="Listing label" value={p.label} onChange={(e) => setP({ ...p, label: e.target.value })} />
          <Input placeholder="Price in € (optional)" inputMode="numeric" aria-label="Price in euros" value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} />
          <Input placeholder="Latitude (optional, for map)" inputMode="decimal" aria-label="Latitude" value={p.lat} onChange={(e) => setP({ ...p, lat: e.target.value })} />
          <Input placeholder="Longitude (optional)" inputMode="decimal" aria-label="Longitude" value={p.lon} onChange={(e) => setP({ ...p, lon: e.target.value })} />
          <Input className="sm:col-span-2" placeholder="Note (optional)" aria-label="Note" value={p.note} onChange={(e) => setP({ ...p, note: e.target.value })} />
          <Button onClick={addProperty} disabled={!/^https?:\/\//.test(p.url.trim())} className="w-fit"><Plus /> Save listing</Button>
        </div>
      </div>
    </div>
  );
}
