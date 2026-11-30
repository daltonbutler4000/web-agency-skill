"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Club } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AddClubButton, ClubCard, SPORTS } from "@/components/clubs";

interface Item { id: string; name: string; region: string; researched: string | null; clubs: Club[] }

export function ClubDirectory({ items }: { items: Item[] }) {
  const { state, notes, setNotes } = useStore();
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("all");
  const [sport, setSport] = useState("all");
  const [lang, setLang] = useState("all");
  const [cost, setCost] = useState("all");

  const all = useMemo(() => items.flatMap((it) => [...it.clubs, ...(state.user[it.id]?.clubs ?? [])].map((club) => ({ club, it }))), [items, state.user]);
  const regions = [...new Set(items.map((i) => i.region))];
  const rows = all.filter(({ club, it }) => {
    if (place !== "all" && place !== it.id && place !== `r:${it.region}`) return false;
    if (sport !== "all" && club.sport !== sport) return false;
    if (lang === "confirmed" && club.englishSpeaking !== "confirmed") return false;
    if (lang === "unknown" && club.englishSpeaking === "confirmed") return false;
    if (cost !== "all" && club.cost !== cost) return false;
    if (q.trim() && !`${club.name} ${club.note ?? ""} ${it.name}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  });
  const confirmed = all.filter((x) => x.club.englishSpeaking === "confirmed").length;
  const empty = items.filter((it) => it.clubs.length === 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 pt-10 pb-6 md:pt-14">
        <div>
          <p className="eyebrow">Clubs</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Who you could ride and run with</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {all.length} clubs, crews and operators found in public sources across {items.length} destinations. {confirmed} are confirmed English-speaking; for the rest the language is simply unknown, which is not the same as “not English”.
          </p>
        </div>
        <AddClubButton destinations={items} />
      </section>

      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-44 flex-1 sm:max-w-64">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clubs" aria-label="Search clubs" className="pl-8" />
        </div>
        <NativeSelect value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Place">
          <NativeSelectOption value="all">All places</NativeSelectOption>
          {regions.map((r) => <NativeSelectOption key={r} value={`r:${r}`}>{r} (all)</NativeSelectOption>)}
          {items.map((i) => <NativeSelectOption key={i.id} value={i.id}>{i.name}</NativeSelectOption>)}
        </NativeSelect>
        <NativeSelect value={sport} onChange={(e) => setSport(e.target.value)} aria-label="Sport">
          <NativeSelectOption value="all">All sports</NativeSelectOption>
          {SPORTS.map((s) => <NativeSelectOption key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</NativeSelectOption>)}
        </NativeSelect>
        <NativeSelect value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          <NativeSelectOption value="all">Any language status</NativeSelectOption>
          <NativeSelectOption value="confirmed">English confirmed</NativeSelectOption>
          <NativeSelectOption value="unknown">Language unknown</NativeSelectOption>
        </NativeSelect>
        <NativeSelect value={cost} onChange={(e) => setCost(e.target.value)} aria-label="Cost">
          <NativeSelectOption value="all">Any cost</NativeSelectOption>
          <NativeSelectOption value="free">Free</NativeSelectOption>
          <NativeSelectOption value="paid">Paid membership</NativeSelectOption>
          <NativeSelectOption value="commercial">Commercial</NativeSelectOption>
          <NativeSelectOption value="unknown">Unknown</NativeSelectOption>
        </NativeSelect>
      </div>

      <p className="mb-4 text-xs text-muted-foreground">{rows.length} shown</p>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">No clubs match these filters.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ club, it }, i) => (
            <ClubCard key={club.id ?? `${it.id}-${i}`} club={club} town={it.name} verified={it.researched ?? undefined} onDelete={club.userAdded ? () => setNotes(it.id, { clubs: notes(it.id).clubs.filter((c) => c.id !== club.id) }) : undefined} />
          ))}
        </div>
      )}
      {empty.length > 0 && (
        <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
          No clubs sourced yet for: {empty.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Link href={`/destinations/${e.id}`} className="underline">{e.name}</Link></span>)}. That means “not researched or not found”, and does not lower their scores.
        </p>
      )}
    </div>
  );
}
