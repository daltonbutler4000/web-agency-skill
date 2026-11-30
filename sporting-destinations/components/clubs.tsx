"use client";

import { useState } from "react";
import { Bike, CalendarClock, Footprints, Globe, MapPin, Mountain, Plus, Trash2, Users, Waves } from "lucide-react";
import type { Club, Sport } from "@/lib/types";
import { newId, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { SourceLink } from "@/components/source-badge";

const SPORT_ICON: Record<Sport, typeof Bike> = { cycling: Bike, running: Footprints, triathlon: Waves, swimming: Waves, trail: Mountain, hiking: Mountain, multi: Users, other: Users };
export const SPORTS: Sport[] = ["running", "cycling", "triathlon", "swimming", "trail", "hiking", "multi", "other"];
const COST_LABEL = { free: "Free", paid: "Membership / paid", commercial: "Commercial operator", unknown: "Cost unknown" };

function Chip({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "good" | "plain" }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium", tone === "good" ? "bg-accent text-[var(--lime-ink)]" : tone === "plain" ? "border text-muted-foreground" : "bg-muted text-muted-foreground")}>{children}</span>;
}

function Row({ icon: Icon, label, children }: { icon: typeof Bike; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 text-xs leading-relaxed">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span><span className="text-muted-foreground">{label}: </span>{children}</span>
    </div>
  );
}

const unknown = <span className="text-muted-foreground italic">not confirmed</span>;

export function ClubCard({ club, town, verified, onDelete }: { club: Club; town?: string; verified?: string; onDelete?: () => void }) {
  const Icon = SPORT_ICON[club.sport] ?? Users;
  const links = [["Website", club.website], ["Strava", club.strava], ["Instagram", club.instagram], ["Facebook", club.facebook]].filter(([, u]) => u) as [string, string][];
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[var(--hairline)] bg-card p-4">
      <header className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <h4 className="leading-snug font-semibold">{club.name}</h4>
          <p className="text-xs text-muted-foreground capitalize">{club.sport}{town ? ` · ${town}` : ""}</p>
        </div>
        {onDelete && <Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label={`Delete ${club.name}`}><Trash2 /></Button>}
      </header>
      <div className="flex flex-wrap gap-1.5">
        {club.englishSpeaking === "confirmed" ? <Chip tone="good">English-speaking · confirmed</Chip> : <Chip tone="plain">Language unknown</Chip>}
        {club.community !== "unknown" && <Chip>{club.community === "international" ? "International" : club.community === "mixed" ? "Mixed local & international" : "Local club"}</Chip>}
        <Chip>{COST_LABEL[club.cost]}</Chip>
        {club.visitorsWelcome === true && <Chip tone="good">Visitors welcome</Chip>}
        {club.visitorsWelcome === false && <Chip>Members only</Chip>}
        {club.userAdded && <Chip tone="plain">Added by me</Chip>}
      </div>
      <div className="space-y-1.5">
        <Row icon={CalendarClock} label="Meets">{club.meetings ?? unknown}</Row>
        <Row icon={MapPin} label="Where">{club.meetingPoint?.name ?? unknown}</Row>
        <Row icon={Footprints} label="Distance & pace">{club.distancePace ?? unknown}</Row>
        {club.languages.length > 0 && <Row icon={Globe} label="Languages">{club.languages.join(", ")}</Row>}
        {club.social && <Row icon={Users} label="Social">{club.social}</Row>}
      </div>
      {club.note && <p className="text-xs leading-relaxed text-muted-foreground">{club.note}</p>}
      <footer className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--hairline)] pt-3 text-xs">
        {links.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">{l}</a>)}
        {links.length === 0 && <span className="text-muted-foreground">No links found</span>}
        {!club.userAdded && <SourceLink url={club.source} verified={verified} className="ml-auto" />}
      </footer>
    </article>
  );
}

const BLANK = { name: "", sport: "running" as Sport, englishSpeaking: "unknown" as Club["englishSpeaking"], cost: "unknown" as Club["cost"], meetings: "", where: "", distancePace: "", website: "", strava: "", instagram: "", facebook: "", note: "", lat: "", lon: "" };

/** Records a club I have found myself. Saved in this browser only. */
export function AddClubButton({ destinationId, destinations }: { destinationId?: string; destinations?: { id: string; name: string }[] }) {
  const { notes, setNotes } = useStore();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [dest, setDest] = useState(destinationId ?? destinations?.[0]?.id ?? "");
  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const num = (s: string) => (s.trim() && !Number.isNaN(Number(s)) ? Number(s) : null);
  const save = () => {
    const club: Club = {
      id: newId(), userAdded: true, name: f.name.trim(), sport: f.sport, community: "unknown", englishSpeaking: f.englishSpeaking, languages: f.englishSpeaking === "confirmed" ? ["English"] : [], visitorsWelcome: null, cost: f.cost,
      meetings: f.meetings.trim() || null, meetingPoint: f.where.trim() ? { name: f.where.trim(), lat: num(f.lat), lon: num(f.lon) } : null, distancePace: f.distancePace.trim() || null, social: null,
      strava: f.strava.trim() || null, instagram: f.instagram.trim() || null, facebook: f.facebook.trim() || null, website: f.website.trim() || null, source: null, note: f.note.trim() || null,
    };
    setNotes(dest, { clubs: [...notes(dest).clubs, club] });
    setF(BLANK);
    setOpen(false);
  };
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><Plus /> Add a club I found</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add a club</DialogTitle>
            <DialogDescription>Saved in this browser and shown alongside the researched clubs, marked “Added by me”.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {destinations && !destinationId && (
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-dest">Destination</Label>
                <NativeSelect id="c-dest" value={dest} onChange={(e) => setDest(e.target.value)} className="w-full">{destinations.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}</NativeSelect>
              </div>
            )}
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-name">Club name</Label><Input id="c-name" value={f.name} onChange={set("name")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-sport">Sport</Label>
              <NativeSelect id="c-sport" value={f.sport} onChange={set("sport")} className="w-full">{SPORTS.map((s) => <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>)}</NativeSelect>
            </div>
            <div className="space-y-1.5"><Label htmlFor="c-eng">English-speaking?</Label>
              <NativeSelect id="c-eng" value={f.englishSpeaking} onChange={set("englishSpeaking")} className="w-full"><NativeSelectOption value="unknown">Unknown</NativeSelectOption><NativeSelectOption value="confirmed">Confirmed</NativeSelectOption></NativeSelect>
            </div>
            <div className="space-y-1.5"><Label htmlFor="c-cost">Cost</Label>
              <NativeSelect id="c-cost" value={f.cost} onChange={set("cost")} className="w-full"><NativeSelectOption value="unknown">Unknown</NativeSelectOption><NativeSelectOption value="free">Free</NativeSelectOption><NativeSelectOption value="paid">Paid</NativeSelectOption><NativeSelectOption value="commercial">Commercial</NativeSelectOption></NativeSelect>
            </div>
            <div className="space-y-1.5"><Label htmlFor="c-meet">Meeting days and times</Label><Input id="c-meet" value={f.meetings} onChange={set("meetings")} placeholder="Sat 09:00" /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-where">Meeting point</Label><Input id="c-where" value={f.where} onChange={set("where")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-lat">Latitude (optional, for the map)</Label><Input id="c-lat" inputMode="decimal" value={f.lat} onChange={set("lat")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-lon">Longitude (optional)</Label><Input id="c-lon" inputMode="decimal" value={f.lon} onChange={set("lon")} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-pace">Typical distance and pace</Label><Input id="c-pace" value={f.distancePace} onChange={set("distancePace")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-web">Website</Label><Input id="c-web" type="url" value={f.website} onChange={set("website")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-strava">Strava</Label><Input id="c-strava" type="url" value={f.strava} onChange={set("strava")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-ig">Instagram</Label><Input id="c-ig" type="url" value={f.instagram} onChange={set("instagram")} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-fb">Facebook</Label><Input id="c-fb" type="url" value={f.facebook} onChange={set("facebook")} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-note">Notes</Label><Textarea id="c-note" value={f.note} onChange={set("note")} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={!f.name.trim() || !dest}>Save club</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
