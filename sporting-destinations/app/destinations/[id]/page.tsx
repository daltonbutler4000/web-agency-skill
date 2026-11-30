import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDestination, getDestinations, toListItem } from "@/lib/data";
import { Profile } from "@/components/profile/profile";

export function generateStaticParams() {
  return getDestinations().map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: PageProps<"/destinations/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getDestination(id)?.name ?? "Destination" };
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[id]">) {
  const { id } = await params;
  const destination = getDestination(id);
  if (!destination) notFound();
  // The other destinations are only needed for ranking, so they are sent in their lighter form.
  const others = getDestinations().filter((d) => d.id !== id).map(toListItem);
  return <Profile destination={destination} others={others} />;
}
