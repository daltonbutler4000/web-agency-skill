"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import type { Club, RatingKey } from "./types";
import { PRESETS, type MyRatings, type Profile, type Weights } from "./scoring";

/** Everything personal lives in the browser under this key. No account, no server. */
const KEY = "sde:v1";
export const BENCHMARK_ID = "palma";
export const MAX_COMPARE = 6; // one colour slot each; slot 0 is the benchmark

export interface SavedProperty {
  id: string;
  url: string;
  label: string;
  priceEur: number | null;
  note: string;
  lat: number | null;
  lon: number | null;
  added: string;
}

export type Status = "none" | "shortlisted" | "ruled-out";

export interface DestinationNotes {
  favourite: boolean;
  status: Status;
  visited: boolean;
  visitedWhen: string;
  notes: string;
  myRatings: MyRatings;
  properties: SavedProperty[];
  clubs: Club[];
}

export const EMPTY_NOTES: DestinationNotes = { favourite: false, status: "none", visited: false, visitedWhen: "", notes: "", myRatings: {}, properties: [], clubs: [] };

export interface State {
  currency: "EUR" | "GBP";
  /** £ per €1. Illustrative default — edit it in Settings. */
  gbpPerEur: number;
  month: number; // 0–11
  profiles: Profile[];
  activeProfileId: string;
  /** Working slider values; may differ from the saved profile until "Save" is pressed. */
  weights: Weights;
  useMyRatings: boolean;
  /** destination id → colour slot (1–5). Slot 0 is reserved for the benchmark. */
  compare: Record<string, number>;
  user: Record<string, DestinationNotes>;
}

const DEFAULT: State = {
  currency: "EUR",
  gbpPerEur: 0.87,
  month: 0,
  profiles: PRESETS,
  activeProfileId: PRESETS[0].id,
  weights: PRESETS[0].weights,
  useMyRatings: true,
  compare: {},
  user: {},
};

let state: State = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      state = { ...DEFAULT, ...JSON.parse(raw) };
      // Categories added after a profile was saved (e.g. public transport) take the preset's default weight.
      const fill = (w: Weights, id: string): Weights => ({ ...(PRESETS.find((p) => p.id === id) ?? PRESETS[0]).weights, ...w });
      state = { ...state, weights: fill(state.weights, state.activeProfileId), profiles: state.profiles.map((p) => ({ ...p, weights: fill(p.weights, p.id) })) };
    }
    else state = { ...DEFAULT, month: new Date().getMonth() };
  } catch {
    /* storage unavailable: keep defaults */
  }
}

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

interface Api {
  state: State;
  /** False during server render and the first client paint. */
  ready: boolean;
  update: (patch: Partial<State>) => void;
  notes: (id: string) => DestinationNotes;
  setNotes: (id: string, patch: Partial<DestinationNotes>) => void;
  setMyRating: (id: string, key: RatingKey, value: number | null) => void;
  toggleCompare: (id: string) => void;
  compareIds: string[];
  slotOf: (id: string) => number | null;
  selectProfile: (id: string) => void;
  saveProfile: () => void;
  saveProfileAs: (name: string) => void;
  resetProfile: () => void;
  deleteProfile: (id: string) => void;
  importState: (json: string) => boolean;
}

const Ctx = createContext<Api | null>(null);
const uid = () => Math.random().toString(36).slice(2, 10);
export const newId = uid;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const snap = useSyncExternalStore(subscribe, () => state, () => DEFAULT);
  const ready = useSyncExternalStore(subscribe, () => loaded, () => false);
  useEffect(() => {
    if (!loaded) {
      load();
      listeners.forEach((l) => l());
    }
  }, []);

  const update = useCallback((patch: Partial<State>) => set({ ...state, ...patch }), []);
  const notes = useCallback((id: string) => ({ ...EMPTY_NOTES, ...snap.user[id] }), [snap.user]);
  const setNotes = useCallback((id: string, patch: Partial<DestinationNotes>) => {
    set({ ...state, user: { ...state.user, [id]: { ...EMPTY_NOTES, ...state.user[id], ...patch } } });
  }, []);
  const setMyRating = useCallback((id: string, key: RatingKey, value: number | null) => {
    const cur = { ...EMPTY_NOTES, ...state.user[id] };
    const myRatings = { ...cur.myRatings };
    if (value == null) delete myRatings[key];
    else myRatings[key] = value;
    set({ ...state, user: { ...state.user, [id]: { ...cur, myRatings } } });
  }, []);

  const toggleCompare = useCallback((id: string) => {
    if (id === BENCHMARK_ID) return; // the benchmark is always in the comparison
    const compare = { ...state.compare };
    if (compare[id] != null) delete compare[id];
    else {
      // Take the lowest free slot so colours already on screen never change.
      const used = new Set(Object.values(compare));
      const free = [1, 2, 3, 4, 5].find((s) => !used.has(s));
      if (free == null) return;
      compare[id] = free;
    }
    set({ ...state, compare });
  }, []);

  const api = useMemo<Api>(() => {
    const compareIds = [BENCHMARK_ID, ...Object.entries(snap.compare).sort((a, b) => a[1] - b[1]).map(([id]) => id)];
    return {
      state: snap,
      ready,
      update,
      notes,
      setNotes,
      setMyRating,
      toggleCompare,
      compareIds,
      slotOf: (id) => (id === BENCHMARK_ID ? 0 : (snap.compare[id] ?? null)),
      selectProfile: (id) => {
        const p = state.profiles.find((x) => x.id === id);
        if (p) set({ ...state, activeProfileId: id, weights: { ...p.weights } });
      },
      saveProfile: () => set({ ...state, profiles: state.profiles.map((p) => (p.id === state.activeProfileId ? { ...p, weights: { ...state.weights } } : p)) }),
      saveProfileAs: (name) => {
        const p: Profile = { id: uid(), name, weights: { ...state.weights } };
        set({ ...state, profiles: [...state.profiles, p], activeProfileId: p.id });
      },
      resetProfile: () => {
        const preset = PRESETS.find((p) => p.id === state.activeProfileId);
        const saved = state.profiles.find((p) => p.id === state.activeProfileId);
        const weights = { ...(preset ?? saved ?? PRESETS[0]).weights };
        set({ ...state, weights, profiles: preset ? state.profiles.map((p) => (p.id === preset.id ? { ...preset } : p)) : state.profiles });
      },
      deleteProfile: (id) => {
        if (PRESETS.some((p) => p.id === id)) return;
        const profiles = state.profiles.filter((p) => p.id !== id);
        set({ ...state, profiles, activeProfileId: PRESETS[0].id, weights: { ...(profiles.find((p) => p.id === PRESETS[0].id) ?? PRESETS[0]).weights } });
      },
      importState: (json) => {
        try {
          const parsed = JSON.parse(json);
          if (typeof parsed !== "object" || !parsed) return false;
          set({ ...DEFAULT, ...parsed });
          return true;
        } catch {
          return false;
        }
      },
    };
  }, [snap, ready, update, notes, setNotes, setMyRating, toggleCompare]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

/** Money formatter that follows the EUR/GBP switch. All source figures are in euros. */
export function useMoney() {
  const { state } = useStore();
  return useCallback(
    (eur: number | null | undefined, opts?: { compact?: boolean; digits?: number }) => {
      if (eur == null) return "—";
      const v = state.currency === "GBP" ? eur * state.gbpPerEur : eur;
      return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: state.currency,
        maximumFractionDigits: opts?.digits ?? 0,
        notation: opts?.compact ? "compact" : "standard",
      }).format(v);
    },
    [state.currency, state.gbpPerEur],
  );
}
