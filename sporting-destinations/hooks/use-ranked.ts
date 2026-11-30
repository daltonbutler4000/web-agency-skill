"use client";

import { useMemo } from "react";
import type { Destination } from "@/lib/types";
import { affordabilityScore, clubCounts, placeCounts, sunshinePerYear, explain, getScores, overallScore, weatherScore, type Explanation, type Overall, type Scores } from "@/lib/scoring";
import { BENCHMARK_ID, useStore, type DestinationNotes } from "@/lib/store";

export interface Ranked {
  d: Destination;
  scores: Scores;
  overall: Overall;
  weather: number | null;
  affordability: number | null;
  rank: number | null;
  why: Explanation;
  counts: ReturnType<typeof clubCounts>;
  places: ReturnType<typeof placeCounts>;
  sun: ReturnType<typeof sunshinePerYear>;
  notes: DestinationNotes;
}

/** Scores every destination under the current slider weights and ranks them. */
export function useRanked(destinations: Destination[]): { ranked: Ranked[]; benchmark: Ranked | null } {
  const { state, notes } = useStore();
  return useMemo(() => {
    const cityLife = Object.fromEntries(destinations.map((d) => [d.id, (state.useMyRatings ? notes(d.id).myRatings.townLife : undefined) ?? d.ratings?.townLife?.value ?? null]));
    const rows = destinations.map((d) => {
      const n = notes(d.id);
      const scores = getScores(d, state.useMyRatings ? n.myRatings : undefined, cityLife);
      return { d, scores, overall: overallScore(scores, state.weights), weather: weatherScore(scores), affordability: affordabilityScore(scores), counts: clubCounts(d), places: placeCounts(d), sun: sunshinePerYear(d), notes: n };
    });
    const bench = rows.find((r) => r.d.id === BENCHMARK_ID) ?? null;
    const order = [...rows].filter((r) => r.overall.score != null).sort((a, b) => b.overall.score! - a.overall.score!);
    const ranked: Ranked[] = rows.map((r) => ({
      ...r,
      rank: r.overall.score == null ? null : order.findIndex((x) => x.d.id === r.d.id) + 1,
      why: explain(r.d, r.scores, state.weights, bench?.scores ?? null),
    }));
    return { ranked, benchmark: ranked.find((r) => r.d.id === BENCHMARK_ID) ?? null };
  }, [destinations, state.weights, state.useMyRatings, notes]);
}
