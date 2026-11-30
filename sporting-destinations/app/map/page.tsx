import type { Metadata } from "next";
import { getDestinations, toListItem } from "@/lib/data";
import { MapExplorer } from "@/components/maps/map-explorer";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return <MapExplorer destinations={getDestinations().map(toListItem)} />;
}
