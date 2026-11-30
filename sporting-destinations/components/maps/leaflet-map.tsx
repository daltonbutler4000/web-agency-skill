"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { GeoJsonObject } from "geojson";

export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  color: string;
  /** Short text inside the pin (a score or a letter). */
  label?: string;
  size?: number;
  popup: React.ReactNode;
}

const land = () => (typeof window === "undefined" ? null : ((window as { __SDE_LAND__?: GeoJsonObject }).__SDE_LAND__ ?? null));

function Fit({ points, fitKey }: { points: MapPoint[]; fitKey: string }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    const b = L.latLngBounds(points.map((p) => [p.lat, p.lon]));
    map.fitBounds(b.pad(0.15), { maxZoom: 13 });
    // Re-fit only when the caller says the set of things to frame has changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

function Pin({ p }: { p: MapPoint }) {
  const icon = useMemo(() => {
    const s = p.size ?? 22;
    return L.divIcon({ className: "", iconSize: [s, s], iconAnchor: [s / 2, s / 2], popupAnchor: [0, -s / 2], html: `<div class="map-pin" style="width:${s}px;height:${s}px;background:${p.color}">${p.label ?? ""}</div>` });
  }, [p.color, p.label, p.size]);
  return (
    <Marker position={[p.lat, p.lon]} icon={icon}>
      <Popup>{p.popup}</Popup>
    </Marker>
  );
}

/** OpenStreetMap map with coloured circular pins. Loaded client-side only (see map.tsx). */
export default function LeafletMap({ points, fitKey, className }: { points: MapPoint[]; fitKey: string; className?: string }) {
  return (
    <MapContainer center={[38, 8]} zoom={5} scrollWheelZoom className={className} style={{ minHeight: 320 }}>
      {land() ? (
        // Hosted preview: map tiles from other sites are blocked, so draw a plain land outline instead.
        <GeoJSON data={land()!} interactive={false} style={{ color: "var(--input)", weight: 1, fillColor: "var(--card)", fillOpacity: 1 }} attribution="Land outline: Natural Earth" />
      ) : (
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      )}
      <Fit points={points} fitKey={fitKey} />
      {points.map((p) => (
        <Pin key={p.id} p={p} />
      ))}
    </MapContainer>
  );
}
