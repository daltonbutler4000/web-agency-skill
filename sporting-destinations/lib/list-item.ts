import type { Destination } from "./types";

/** Lighter copy for list pages: drops long prose that only the profile page shows. */
export function toListItem(d: Destination): Destination {
  return {
    ...d,
    cycling: d.cycling ? { ...d.cycling, overview: null, groupRides: [], events: [] } : undefined,
    running: d.running ? { ...d.running, overview: null, coastalRoutes: [], events: [] } : undefined,
    townLife: d.townLife ? { ...d.townLife, cosmopolitan: null, internationalCommunity: null, dining: null, remoteWork: null } : undefined,
  };
}
