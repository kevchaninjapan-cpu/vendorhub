"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MLMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SearchListing } from "@/types/marketplace-public";
import { AUCKLAND_DEFAULT_VIEW, listingsBbox } from "@/lib/marketplace/geo";
import { pinPrice } from "@/lib/marketplace/format";

// MapLibre draws the map in a background "worker" (maplibre-gl v6 uses a
// module worker). Next.js can't load the worker that MapLibre points to
// inside node_modules (the browser gets a web page instead of a script, so
// the map stays blank). We serve MapLibre's own worker files from
// /public/maplibre instead. The installer copies them there from
// node_modules; run it again after upgrading maplibre-gl.
const WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";
if (typeof window !== "undefined") {
  const ml = maplibregl as unknown as { setWorkerUrl?: (url: string) => void; workerUrl?: string };
  if (typeof ml.setWorkerUrl === "function") ml.setWorkerUrl(WORKER_URL);
  else ml.workerUrl = WORKER_URL;
}

// LINZ Basemaps vector style — Topographic, NZ-hosted, free.
// Register at https://basemaps.linz.govt.nz/ to get an API key.
function linzStyleUrl(): string {
  const key = process.env.NEXT_PUBLIC_LINZ_API_KEY;
  if (!key) {
    console.warn(
      "[MapCanvas] NEXT_PUBLIC_LINZ_API_KEY is not set. " + "Get a free key at https://basemaps.linz.govt.nz/"
    );
  }
  return `https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=${key ?? ""}`;
}

export default function MapCanvas({
  listings,
  onBboxChange,
  fitToResults = true,
}: {
  listings: SearchListing[];
  onBboxChange: (bbox: [number, number, number, number]) => void;
  /** Zoom to fit the results. Turned off when the search came from moving the map. */
  fitToResults?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: linzStyleUrl(),
      center: AUCKLAND_DEFAULT_VIEW.center,
      zoom: AUCKLAND_DEFAULT_VIEW.zoom,
      // We add our own compact credit below, so turn off the default one
      // (otherwise the LINZ credit shows twice).
      attributionControl: false,
    });

    mapRef.current = map;

    // Helpful error logging if tiles fail to load (usually a bad API key)
    map.on("error", (e) => {
      console.error("[MapCanvas] MapLibre error:", e?.error?.message ?? e);
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    // Only react to moves the user made (drag, scroll, pinch or the zoom buttons).
    // Zooming to fit the results is done by code and has no originalEvent, so it is
    // ignored here. This stops the "fit -> new search -> fit again" loop.
    map.on("moveend", (e) => {
      if (!(e as { originalEvent?: unknown }).originalEvent) return;
      const b = map.getBounds();
      onBboxChange([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    listings.forEach((l) => {
      if (l.lng == null || l.lat == null) return;

      const el = document.createElement("a");
      el.href = `/listings/${l.region?.toLowerCase()}/${l.suburb
        ?.toLowerCase()
        .replace(/\s+/g, "-")}/${l.slug}`;
      // Sunday price pins: purple pill with a white edge
      el.className =
        "block rounded-full border-2 border-white bg-sunday-purple px-2.5 py-1 text-xs font-bold text-white shadow-md transition hover:scale-110 hover:bg-blue-700";
      el.textContent = pinPrice(l.asking_price, l.price_text);

      const marker = new maplibregl.Marker({ element: el }).setLngLat([l.lng, l.lat]).addTo(map);
      markersRef.current.push(marker);
    });

    // Don't move the map if the user just moved it themselves
    if (!fitToResults) return;

    const bbox = listingsBbox(listings);
    if (bbox) {
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        { padding: 40, maxZoom: 14, duration: 300 }
      );
    }
  }, [listings, fitToResults]);

  return <div ref={containerRef} className="h-full w-full" />;
}
