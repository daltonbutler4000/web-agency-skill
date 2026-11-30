"use client";

import { useState } from "react";
import { RotateCcw, Save, Trash2 } from "lucide-react";
import { CATEGORIES, PRESETS, type CategoryKey } from "@/lib/scoring";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

/** Sliders that set how much each category matters, plus the saved profiles. */
export function RankingPanel({ className }: { className?: string }) {
  const { state, update, selectProfile, saveProfile, saveProfileAs, resetProfile, deleteProfile } = useStore();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const active = state.profiles.find((p) => p.id === state.activeProfileId);
  const dirty = !!active && CATEGORIES.some((c) => active.weights[c.key] !== state.weights[c.key]);
  const isPreset = PRESETS.some((p) => p.id === state.activeProfileId);
  const setWeight = (k: CategoryKey, v: number) => update({ weights: { ...state.weights, [k]: v } });

  return (
    <div className={cn("space-y-6", className)}>
      <div>
        <p className="eyebrow mb-2">What matters to you</p>
        <div className="flex flex-wrap gap-1.5">
          {state.profiles.map((p) => (
            <button
              key={p.id}
              onClick={() => selectProfile(p.id)}
              aria-pressed={p.id === state.activeProfileId}
              className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", p.id === state.activeProfileId ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}
            >
              {p.name}
            </button>
          ))}
        </div>
        {active?.description && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{active.description}</p>}
      </div>

      <div className="space-y-4">
        {CATEGORIES.map((c) => {
          const v = state.weights[c.key];
          return (
            <div key={c.key}>
              <div className="mb-2 flex items-baseline justify-between gap-2 text-sm">
                <label htmlFor={`w-${c.key}`} className={cn(v === 0 && "text-muted-foreground")}>
                  {c.label}
                </label>
                <span className="tnum text-xs text-muted-foreground">{v === 0 ? "off" : v}</span>
              </div>
              <Slider id={`w-${c.key}`} aria-label={`${c.label} importance`} min={0} max={10} step={1} value={[v]} onValueChange={(val) => setWeight(c.key, Array.isArray(val) ? val[0] : (val as number))} />
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-[var(--hairline)] pt-4">
        {naming ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) saveProfileAs(name.trim());
              setNaming(false);
              setName("");
            }}
          >
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Profile name" aria-label="New profile name" />
            <Button type="submit" size="sm" disabled={!name.trim()}>
              Save
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={saveProfile} disabled={!dirty}>
              <Save /> Save to “{active?.name}”
            </Button>
            <Button size="sm" variant="outline" onClick={() => setNaming(true)}>
              Save as new…
            </Button>
            <Button size="sm" variant="ghost" onClick={resetProfile} title={isPreset ? "Restore this preset's original weights" : "Discard unsaved changes"}>
              <RotateCcw /> Reset
            </Button>
            {!isPreset && (
              <Button size="sm" variant="ghost" onClick={() => deleteProfile(state.activeProfileId)}>
                <Trash2 /> Delete
              </Button>
            )}
          </div>
        )}
        <p className="text-[11px] leading-relaxed text-muted-foreground">{dirty ? "Unsaved changes — rankings already reflect them." : "Profiles are saved in this browser."}</p>
      </div>

      <label className="flex items-start gap-3 border-t border-[var(--hairline)] pt-4 text-xs leading-relaxed text-muted-foreground">
        <Switch checked={state.useMyRatings} onCheckedChange={(v) => update({ useMyRatings: !!v })} className="mt-0.5" />
        <span>
          <span className="block font-medium text-foreground">Use my own ratings</span>
          Where I have rated a destination myself, my rating replaces the editorial one.
        </span>
      </label>
    </div>
  );
}
