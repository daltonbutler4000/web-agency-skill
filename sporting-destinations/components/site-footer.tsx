export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[var(--hairline)]">
      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-10 text-xs leading-relaxed text-muted-foreground sm:px-6 md:grid-cols-3">
        <p>
          <span className="font-medium text-foreground">Sol &amp; Sport</span> is a personal research tool. Nothing here is advice; check every figure against its source before acting on it.
        </p>
        <p>
          Climate: <a className="underline" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0), ERA5 reanalysis. Maps and points of interest © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors. Photographs: Wikimedia Commons, credited on each image.
        </p>
        <p>
          Every figure is labelled <em>verified</em>, <em>estimate</em>, <em>subjective</em> or <em>no data</em>. Missing data never lowers a score. Your notes and settings are stored only in this browser.
        </p>
      </div>
    </footer>
  );
}
