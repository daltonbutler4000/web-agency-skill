# Sol & Sport — personal sporting destination explorer

A personal research tool for comparing southern European towns as places to ride, run, winter and
possibly buy, with Palma de Mallorca as the benchmark. Not a commercial product.

```bash
npm install
npm run dev        # http://localhost:3000
```

Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Lucide · Recharts · Leaflet + OpenStreetMap ·
Geist. No login, no database: personal data lives in the browser's local storage.

## What is in it

| Page | What it does |
|---|---|
| **Explore** `/` | Cards, table or map of all destinations. Month picker, EUR/GBP, sorting by any score or figure, filters (region, status, sand type, confirmed English-speaking club, price cap, minimum temperature, minimum score per category). Ranking sliders with three presets and your own saved profiles. |
| **Compare** `/compare` | Up to six destinations side by side (Palma is locked in). Day and night temperature, sunshine, rainfall, wind, price and rent charts, plus a table for cycling, running, facilities, community, beaches, town life and access. |
| **Weather** `/weather` | A month-by-month heat table for every destination: day and night temperature, rainfall, wet days, wind and modelled sunshine, sortable by any month, with the difference from Palma in each cell. |
| **Destination** `/destinations/[id]` | Cycling, running, sporting community, climate, beaches, affordability, town life and "My research" (notes, visits, own ratings, saved listings, clubs I found). |
| **Map** `/map` | Toggleable layers: destinations, beaches, climbs, cycling shops, cafés, running shops, clubs and meeting points, gyms, saved properties. |
| **Clubs** `/clubs` | Every sourced club in one filterable directory, split by "English confirmed" and "language unknown". |
| **Shortlist** `/shortlist` | Favourites, shortlisted, ruled out, notes; JSON export/import; the £/€ rate. |

## Data

One file per destination in `data/destinations/<id>.json` (shape: `lib/types.ts`). **To add a destination,
add a file** with at least `id`, `name`, `region`, `country`, `lat`, `lon`; it appears everywhere, with every
unknown shown as "No data yet". Then fill it in:

```bash
npm run data:climate -- <id>     # 10-year monthly climate from Open-Meteo at the town's own coordinates
npm run data:photos              # lead photo + author + licence from Wikimedia Commons
npm run data:pois -- <id>        # cycling/sports shops, gyms, tracks from OpenStreetMap (Overpass)
node scripts/merge-research.mjs file.json   # merge a shops + transport research file (shape in the script)
```

Behind a proxy, run them with `NODE_USE_ENV_PROXY=1`.

### The four labels

Every figure carries one of these, and a source link plus the date it was checked where one exists.

- **Verified** – the figure is stated by the linked public source.
- **Estimate** – derived (for example a two-bedroom price from €/m² × 75 m²), older, second-hand, or for a wider area than the town.
- **Subjective** – an editorial 0–10 rating with a one-line rationale. You can overrule any of them with your own rating.
- **No data yet** – not researched or not found.

### Scoring

- Seven categories use the subjective ratings: cycling, running, international sporting community, beaches, town life, accessibility, public transport.
- Four are calculated (`lib/scoring.ts`): winter sunshine (Dec–Feb day temperature, sunshine, wet days), summer climate (Jun–Sep, judged for training comfort, so heat and warm nights lose points), property affordability (10 at ≤ €1,000/m², 0 at ≥ €6,000/m²) and rental affordability (10 at ≤ €6, 0 at ≥ €20 per m² per month).
- The overall score is the weighted mean of the categories **that have data**; weights are re-normalised. A missing value is never treated as a low score, and minimum-score filters keep unknowns visible. Each profile page says what share of your weights had data behind it.
- "Weather" and "Affordability" on the cards are combinations (60 % winter / 40 % summer; mean of buy and rent).

## Honest state of the initial data (researched 30 November 2026)

- **44 destinations**: the original 26 plus nine on Tenerife, four more on Gran Canaria, four in Greece (Argostoli, Rhodes Town, Kalamata, Corfu Town) and Santa Ponsa. The eighteen later ones have no stored climate or photo yet.
- **Later passes added** public transport, hiking, swimming, more shops and more beaches. Beach quality is calculated from the beach list where two or more beaches are listed (`beachScore` in `lib/scoring.ts`).
- **A second pass added popularity signals**: Strava clubs, Facebook and Meetup groups, specialist shops, cycling cafés and events. Member counts are as shown in search snippets. Reddit and InterNations could not be searched.

- **Climate** – Open-Meteo Historical Weather API (ERA5 reanalysis), monthly means for 2015–2024 at each town's
  own coordinates, so north and south Gran Canaria differ. It is modelled grid data (cells of roughly 10 km), not
  station records. **Only 7 of 26 towns are baked into the JSON** (Alcúdia, Alghero, Almería, Arguineguín, Avola,
  Cagliari, Cefalù) on the first day; all 44 are stored now. If a new town has none, the app fetches the same data
  in your browser on first visit and caches it (`lib/climate.ts`); run `npm run data:climate` to store them permanently.
- **Clubs, shops, climbs, events, prices, beaches** – gathered by web search on the date above. The pages
  themselves (idealista, immobiliare.it, Spitogatos, parkrun, club sites) could not be opened from the build
  environment, so figures were read from search-result extracts. "Verified" here therefore means "the linked
  source states this", not "re-checked on the page". Property figures quoted second-hand are labelled as such in their notes.
- **Coverage is uneven.** Palma, Las Palmas, Palermo, Chania, Heraklion and Cagliari are reasonably covered.
  Port de Sóller, Pula, Avola, Fontane Bianche and Syracuse are thin. Empty lists mean "not researched yet".
- **English-speaking clubs** – only marked "confirmed" where a source says so. Most clubs are "language unknown".
- **No property listings are included**, only links to portal searches and a described estimate of what about £180,000 buys.
- **Points of interest from OpenStreetMap were not fetched** (Overpass was unreachable from the build environment).
  The Gyms layer is empty and shop lists are short until `npm run data:pois` is run.
- **Photos** are hot-linked from Wikimedia Commons with author and licence shown; beaches have no photos yet.
- Airport distances, some populations, some beach sand types and "distance from town" for climbs are approximations and say so.

## Assumptions and decisions

- **Comparison is capped at six** so each destination can keep one clearly distinguishable colour in every chart
  (palette checked for colour-vision deficiency in light and dark). Palma is always the dark green.
- **GBP** uses an editable illustrative rate (default £0.87 per €1), not a live feed. All source figures are in euros.
- **Destination ids are URL slugs**; Maspalomas/Meloneras and Arguineguín/Patalavaca/Puerto de Mogán share municipality-level
  property figures (noted on each).
- Summer is scored for exercising in, not sunbathing. Change the constants in `lib/scoring.ts` if you disagree.
- Third-party terms: nothing is scraped at runtime; portal data is linked, not copied; OSM and Open-Meteo are attributed in the footer.

## Hosted preview (no server)

`node preview/build.mjs <outDir> [photosDir]` bundles the same components into one static page (hash routing,
data and a land outline shipped beside it) for places where Next.js cannot run and other sites cannot be
reached, such as a Claude Artifact. There the map shows a plain land outline instead of OpenStreetMap tiles,
and climate is limited to what is stored in the JSON files.

## Layout

```
app/                    routes (server components load JSON, client components do the rest)
components/             explore/, compare/, profile/, maps/, charts, clubs, research panel, ui/ (shadcn)
lib/                    types, data loader, scoring, local-storage store, browser climate fallback
hooks/use-ranked.ts     scores + ranks every destination under the current weights
data/destinations/      one JSON file per destination
scripts/                fetch-climate, fetch-photos, fetch-pois
preview/                single-page build for the hosted preview
```
