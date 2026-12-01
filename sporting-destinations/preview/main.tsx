// Entry point for the hosted single-page preview (see preview/build.mjs). The real app is the Next.js one.
import { useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import type { GeoJsonObject } from "geojson";
import "../app/globals.css";
import type { Destination } from "@/lib/types";
import { toListItem } from "@/lib/list-item";
import { StoreProvider } from "@/lib/store";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Explorer } from "@/components/explore/explorer";
import { CompareView } from "@/components/compare/compare-view";
import { MapExplorer } from "@/components/maps/map-explorer";
import { ClubDirectory } from "@/components/club-directory";
import { ShortlistView } from "@/components/shortlist-view";
import { WeatherView } from "@/components/weather-view";
import { Profile } from "@/components/profile/profile";
import { toHash } from "./shims/link";
import { useRoute } from "./shims/navigation";

const w = window as { __SDE_STATIC__?: boolean; __SDE_LAND__?: GeoJsonObject };
w.__SDE_STATIC__ = true;

// Theme: follow the host page (data-theme or the system setting) until the in-page toggle is used.
const root = document.documentElement;
function applyTheme() {
  let saved: string | null = null;
  try { saved = localStorage.getItem("sde-theme"); } catch {}
  const host = root.getAttribute("data-theme");
  const dark = saved ? saved === "dark" : host ? host === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.classList.toggle("dark", dark);
}
applyTheme();
new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

// Links: app paths become route hashes; "#section" links scroll within the current page.
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest?.("a");
  const href = a?.getAttribute("href");
  if (!a || !href) return;
  if (href.startsWith("/")) {
    e.preventDefault();
    window.location.hash = toHash(href);
  } else if (href.startsWith("#")) {
    const el = document.getElementById(href.slice(1));
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
});

function App({ all }: { all: Destination[] }) {
  const route = useRoute();
  const list = useMemo(() => all.map(toListItem), [all]);
  const clubItems = useMemo(() => all.map((d) => ({ id: d.id, name: d.name, region: d.region, researched: d.researched ?? null, clubs: d.clubs ?? [] })), [all]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  const dest = route.startsWith("d-") ? all.find((d) => d.id === route.slice(2)) : undefined;
  const others = useMemo(() => (dest ? list.filter((d) => d.id !== dest.id) : []), [dest, list]);
  return (
    <StoreProvider>
      <SiteHeader />
      <main className="flex-1">
        {dest ? <Profile key={dest.id} destination={dest} others={others} />
          : route === "compare" ? <CompareView destinations={list} />
          : route === "weather" ? <WeatherView destinations={list} />
          : route === "map" ? <MapExplorer destinations={list} />
          : route === "clubs" ? <ClubDirectory items={clubItems} />
          : route === "shortlist" ? <ShortlistView destinations={list} />
          : <Explorer destinations={list} />}
      </main>
      <SiteFooter />
    </StoreProvider>
  );
}

const el = document.getElementById("root")!;
Promise.all([fetch("destinations.json").then((r) => r.json()), fetch("land.json").then((r) => r.json()).catch(() => null)])
  .then(([all, land]: [Destination[], GeoJsonObject | null]) => {
    if (land) w.__SDE_LAND__ = land;
    all.sort((a, b) => Number(!!b.benchmark) - Number(!!a.benchmark) || a.region.localeCompare(b.region) || a.name.localeCompare(b.name));
    createRoot(el).render(<App all={all} />);
  })
  .catch(() => { el.textContent = "The destination data could not be loaded. Try reloading the page."; });
