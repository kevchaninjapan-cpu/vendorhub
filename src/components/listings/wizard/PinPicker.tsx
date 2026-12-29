"use client";

// Small map in step 1 of the listing wizard. The seller drags the pin (or taps
// the map) to put it exactly on their home, because the address lookup can be
// a house or two out.

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ensureMaplibreWorker, linzStyleUrl, MAP_PURPLE } from "@/lib/maps/maplibreSetup";

ensureMaplibreWorker();

export default function PinPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: linzStyleUrl(),
      center: [lng, lat],
      zoom: 17,
      attributionControl: false,
    });
    map.on("error", (e) => console.error("[PinPicker] MapLibre error:", e?.error?.message ?? e));
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    const marker = new maplibregl.Marker({ draggable: true, color: MAP_PURPLE }).setLngLat([lng, lat]).addTo(map);
    marker.on("dragend", () => {
      const p = marker.getLngLat();
      onChangeRef.current(p.lat, p.lng);
    });
    map.on("click", (e) => {
      marker.setLngLat(e.lngLat);
      onChangeRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    return () => map.remove();
    // Created once. A new address search remounts this component (see key in Step1Address).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Map. Drag the pin or tap the map to move it onto your home."
      className="h-64 w-full overflow-hidden rounded-2xl ring-1 ring-slate-200 sm:h-72"
    />
  );
}
