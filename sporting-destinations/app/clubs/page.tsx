import type { Metadata } from "next";
import { getDestinations } from "@/lib/data";
import { ClubDirectory } from "@/components/club-directory";

export const metadata: Metadata = { title: "Clubs" };

export default function ClubsPage() {
  const items = getDestinations().map((d) => ({ id: d.id, name: d.name, region: d.region, researched: d.researched ?? null, clubs: d.clubs ?? [] }));
  return <ClubDirectory items={items} />;
}
