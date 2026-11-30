"use client";

import dynamic from "next/dynamic";

export type { MapPoint } from "./leaflet-map";

/** Leaflet touches `window`, so it is only ever rendered in the browser. */
export const Map = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-80 place-items-center rounded-xl bg-muted text-sm text-muted-foreground">Loading map…</div>,
});
