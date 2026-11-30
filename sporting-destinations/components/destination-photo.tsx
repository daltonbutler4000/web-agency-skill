"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Photo } from "@/lib/types";

/** Destination or beach photograph with credit. Falls back to a contour-line placeholder (clearly not a photo). */
export function DestinationPhoto({ photo, name, className, large, showCredit = true }: { photo?: Photo | null; name: string; className?: string; large?: boolean; showCredit?: boolean }) {
  // 0 = preferred size, 1 = fallback size, 2 = give up and show the placeholder.
  const [step, setStep] = useState(0);
  const thumb = photo?.thumb ?? photo?.url ?? null;
  // Commons serves standard widths; 1920px is the 2x version of the stored 960px thumbnail.
  const big = thumb?.includes("/960px-") ? thumb.replace("/960px-", "/1920px-") : thumb;
  const candidates = large ? [big, thumb] : [thumb, photo?.url ?? null];
  const src = step < 2 ? candidates[step] : null;
  const failed = !src;
  const next = () => setStep((s) => s + 1);
  return (
    <div className={cn("relative overflow-hidden bg-[#1d3a2c]", className)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={name}
          loading="lazy"
          onError={next}
          // An image that failed before React hydrated never fires onError, so check on mount too.
          ref={(el) => { if (el && el.complete && el.naturalWidth === 0) next(); }}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center" aria-hidden>
          <svg className="absolute inset-0 size-full opacity-30" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path key={i} d={`M-20 ${250 - i * 34} C 80 ${190 - i * 30}, 150 ${290 - i * 40}, 240 ${220 - i * 32} S 380 ${180 - i * 30}, 430 ${230 - i * 36}`} fill="none" stroke="#b5dc4e" strokeWidth="1" />
            ))}
          </svg>
          <span className="relative text-xs tracking-widest text-white/60 uppercase">No photo yet</span>
        </div>
      )}
      {showCredit && photo && !failed && (
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="absolute right-0 bottom-0 max-w-[80%] truncate rounded-tl-md bg-black/45 px-1.5 py-0.5 text-[9px] text-white/80 hover:text-white">
          {[photo.credit, photo.license].filter(Boolean).join(" · ") || "Wikimedia Commons"}
        </a>
      )}
    </div>
  );
}
