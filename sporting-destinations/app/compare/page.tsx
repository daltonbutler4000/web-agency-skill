import type { Metadata } from "next";
import { getDestinations, toListItem } from "@/lib/data";
import { CompareView } from "@/components/compare/compare-view";

export const metadata: Metadata = { title: "Compare" };

export default function ComparePage() {
  return <CompareView destinations={getDestinations().map(toListItem)} />;
}
