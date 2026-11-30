import fs from "node:fs";
import path from "node:path";
import type { Destination } from "./types";

// Every *.json file in data/destinations is a destination. Add a file and it appears everywhere.
const DIR = path.join(process.cwd(), "data", "destinations");

let cache: Destination[] | null = null;

export function getDestinations(): Destination[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const list = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) as Destination);
  // Benchmark first, then grouped by region in a stable order.
  list.sort((a, b) => Number(!!b.benchmark) - Number(!!a.benchmark) || a.region.localeCompare(b.region) || a.name.localeCompare(b.name));
  cache = list;
  return list;
}

export function getDestination(id: string): Destination | undefined {
  return getDestinations().find((d) => d.id === id);
}

export { toListItem } from "./list-item";
