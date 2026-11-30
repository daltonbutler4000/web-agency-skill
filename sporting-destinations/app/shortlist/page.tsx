import type { Metadata } from "next";
import { getDestinations, toListItem } from "@/lib/data";
import { ShortlistView } from "@/components/shortlist-view";

export const metadata: Metadata = { title: "Shortlist" };

export default function ShortlistPage() {
  return <ShortlistView destinations={getDestinations().map(toListItem)} />;
}
