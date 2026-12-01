import type { Metadata } from "next";
import { getDestinations, toListItem } from "@/lib/data";
import { WeatherView } from "@/components/weather-view";

export const metadata: Metadata = { title: "Weather" };

export default function WeatherPage() {
  return <WeatherView destinations={getDestinations().map(toListItem)} />;
}
