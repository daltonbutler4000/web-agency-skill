import { getDestinations, toListItem } from "@/lib/data";
import { Explorer } from "@/components/explore/explorer";

export default function ExplorePage() {
  return <Explorer destinations={getDestinations().map(toListItem)} />;
}
