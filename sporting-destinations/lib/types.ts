// Shape of data/destinations/<id>.json. Anything unknown is null / [] — never a guess.

/** How much to trust a figure. Shown as a badge next to every data point. */
export type DataStatus = "verified" | "estimate" | "subjective" | "missing";

export interface SourceRef {
  url: string | null;
  label?: string;
  /** ISO date the figure was last checked against the source. */
  verified: string;
  status: DataStatus;
}

export interface MonthClimate {
  month: number; // 1–12
  tempDayC: number;
  tempNightC: number;
  sunshineHoursPerDay: number;
  rainfallMm: number;
  rainyDays: number;
  windKmh: number;
  /** Average number of days in the month with sunshine for at least 60% of daylight. Absent in older files. */
  sunnyDays?: number;
}

export interface Climate {
  monthly: MonthClimate[];
  period: string;
  gridPoint?: { lat: number; lon: number; elevationM: number };
  method: string;
  source: SourceRef;
}

export interface Photo {
  url: string;
  thumb?: string;
  credit: string | null;
  license: string | null;
  sourceUrl: string;
}

export interface Climb {
  name: string;
  distanceKm: number | null;
  elevationGainM: number | null;
  avgGradientPct: number | null;
  summitM: number | null;
  distanceFromTownKm: number | null;
  lat: number | null;
  lon: number | null;
  note: string | null;
  source: string | null;
}

export interface Place {
  name: string;
  type: "shop" | "repair" | "rental" | "cafe" | "running-shop" | "outdoor-shop" | "gym" | "track";
  note?: string | null;
  lat: number | null;
  lon: number | null;
  url?: string | null;
  source: string | null;
}

export interface NamedItem {
  name: string;
  schedule?: string | null;
  month?: string | null;
  distances?: string | null;
  distanceKm?: number | null;
  note?: string | null;
  url?: string | null;
  lat?: number | null;
  lon?: number | null;
  source: string | null;
}

export type Sport = "running" | "cycling" | "triathlon" | "swimming" | "trail" | "hiking" | "multi" | "other";

export interface Club {
  name: string;
  sport: Sport;
  community: "international" | "local" | "mixed" | "unknown";
  englishSpeaking: "confirmed" | "unknown";
  languages: string[];
  visitorsWelcome: boolean | null;
  cost: "free" | "paid" | "commercial" | "unknown";
  meetings: string | null;
  meetingPoint: { name: string; lat: number | null; lon: number | null } | null;
  distancePace: string | null;
  social: string | null;
  strava: string | null;
  instagram: string | null;
  facebook: string | null;
  website: string | null;
  source: string | null;
  note: string | null;
  /** Present only on clubs added by me in the browser. */
  userAdded?: boolean;
  id?: string;
}

/** A group that lives online: a Strava club, Facebook group, subreddit, Meetup… A signal of how active a place is. */
export interface OnlineCommunity {
  name: string;
  platform: "strava" | "facebook" | "reddit" | "meetup" | "instagram" | "internations" | "whatsapp" | "other";
  topic: string;
  /** Only when the source showed a number. */
  members: number | null;
  membersAsOf: string | null;
  englishSpeaking: "confirmed" | "unknown";
  url: string | null;
  source: string | null;
  note: string | null;
}

export type SandType = "white" | "golden" | "black-volcanic" | "pebble" | "rocky" | "mixed" | "unknown";

export interface Beach {
  name: string;
  sand: SandType;
  origin: "natural" | "artificial" | "unknown";
  distanceKm: number | null;
  lat: number | null;
  lon: number | null;
  note: string | null;
  source: string | null;
  photo?: Photo | null;
}

export interface Figure {
  value: number;
  period: string | null;
  status: "verified" | "estimate";
  note: string | null;
  source: string | null;
}

export interface Range {
  low: number;
  high: number;
  status: "verified" | "estimate";
  note: string | null;
  source?: string | null;
}

export interface Rating {
  value: number;
  rationale: string;
}

export type RatingKey = "cycling" | "running" | "community" | "beach" | "townLife" | "accessibility" | "transport" | "hiking" | "swimming" | "withinHour";

export interface Transport {
  summary: string | null;
  busHub: string | null;
  operators: { name: string; url: string | null }[];
  rail: string | null;
  airportLink: string | null;
  /** How realistic daily life is without a car. */
  carFree: "easy" | "possible" | "hard" | null;
  sources: string[];
}

export interface Destination {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  benchmark?: boolean;
  /** ISO date the research for this file was done. */
  researched?: string;
  /** English Wikipedia article title, used by scripts/fetch-photos.mjs. */
  wikipediaTitle?: string | null;
  summary?: string | null;
  photo?: Photo | null;
  population?: { value: number; year: number | null; source: string | null } | null;
  airport?: { name: string; code: string | null; distanceKm: number | null; driveMinutes: number | null; ukFlights: string | null; source: string | null } | null;
  climate?: Climate | null;
  cycling?: {
    overview: string | null;
    roadQuality: string | null;
    traffic: string | null;
    climbs: Climb[];
    places: Place[];
    groupRides: NamedItem[];
    events: NamedItem[];
  };
  running?: {
    overview: string | null;
    shops: NamedItem[];
    parkruns: NamedItem[];
    coastalRoutes: NamedItem[];
    trail: string | null;
    tracks: NamedItem[];
    events: NamedItem[];
  };
  clubs?: Club[];
  /** Online groups found in public search results. */
  communities?: OnlineCommunity[];
  /** One-line factual signals of popularity (pro-team camps, big events…), each with a source. */
  signals?: { text: string; source: string | null }[];
  /** Triathlon, swimming and other events that are neither purely cycling nor running. */
  otherEvents?: NamedItem[];
  /** Editorial read of how big and how international the scene looks, and what was not found. */
  sceneSummary?: string | null;
  beaches?: Beach[];
  property?: {
    pricePerSqmEur: Figure | null;
    rentPerSqmEur: Figure | null;
    twoBedEur: Range | null;
    threeBedEur: Range | null;
    longTermRentEur: Range | null;
    roomRentEur: Range | null;
    budget180kGbp: string | null;
    listingLinks: { label: string; url: string }[];
  };
  townLife?: {
    cosmopolitan: string | null;
    internationalCommunity: string | null;
    dining: string | null;
    coworking: { name: string; url: string | null; source: string | null }[];
    seasonality: "year-round" | "mixed" | "seasonal" | null;
    seasonalityNote: string | null;
    remoteWork: string | null;
    pros: string[];
    cons: string[];
  };
  hiking?: { overview: string | null; routes: (NamedItem & { ascentM?: number | null })[] } | null;
  swimming?: {
    overview: string | null;
    pools: (NamedItem & { lengthM?: number | null })[];
    openWater: NamedItem[];
    seaTemp: { winterC: number | null; summerC: number | null; source: string | null } | null;
  } | null;
  /** What is reachable in about an hour's drive. */
  withinHour?: {
    summary: string | null;
    terrain: string | null;
    highestPointM: number | null;
    highlights: { name: string; type: "mountain" | "beach" | "town" | "city" | "nature" | "culture" | "island"; minutes: number | null; estimated: boolean; note: string | null; source: string | null }[];
    justBeyond: { name: string; minutes: number | null; note: string | null }[];
    scores: Partial<Record<"mountains" | "coast" | "towns" | "nature", Rating | null>>;
  } | null;
  /** The nearest proper city, for towns that are not one themselves. */
  nearCity?: { name: string; id: string | null; minutes: number; cityLife: number | null; note: string } | null;
  /** Public transport and living without a car. */
  transport?: Transport | null;
  /** Editorial 0–10 ratings. Always labelled "subjective" in the UI. */
  ratings?: Partial<Record<RatingKey, Rating | null>>;
  /** OpenStreetMap points written by scripts/fetch-pois.mjs. */
  pois?: { fetched: string; source: string; items: Place[] } | null;
}
