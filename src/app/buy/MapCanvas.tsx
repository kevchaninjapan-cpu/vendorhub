"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MLMap, GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SearchListing } from "@/types/marketplace-public";
import { AUCKLAND_DEFAULT_VIEW, listingsBbox } from "@/lib/marketplace/geo";
import { pinPrice } from "@/lib/marketplace/format";
import { circleRing, ensureMaplibreWorker, linzStyleUrl, MAP_PURPLE } from "@/lib/maps/maplibreSetup";

ensureMaplibreWorker();

// Hidden addresses: the server only sends a position rounded to about 100 m,
// so we draw an area big enough to always contain the home, instead of a pin
// that looks exact but lands on a neighbour's house.
const APPROX_RADIUS_M = 200;
const APPROX_SOURCE = "vh-approx-areas";

function approxAreas(listings: SearchListing[]) {
  return {
    type: "FeatureCollection" as const,
    features: listings
      .filter((l) => l.display_address_masked && l.lng != null && l.lat != null)
      .map((l) => ({
        type: "Feature" as const,
        properties: { id: l.id },
        geometry: { type: "Polygon" as const, coordinates: [circleRing(l.lng!, l.lat!, APPROX_RADIUS_M)] },
      })),
  };
}

function listingHref(l: SearchListing) {
  return `/listings/${l.region?.toLowerCase()}/${l.suburb?.toLowerCase().replace(/\s+/g, "-")}/${l.slug}`;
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
  const loadedRef = useRef(false);
  const latestRef = useRef<SearchListing[]>(listings);
  latestRef.current = listings;

  // Draw (or redraw) the approximate areas. Safe to call before the map loads.
  function drawAreas(map: MLMap, items: SearchListing[]) {
    if (!loadedRef.current) return;
    const data = approxAreas(items);
    const src = map.getSource(APPROX_SOURCE) as GeoJSONSource | undefined;
    if (src) {
      src.setData(data);
      return;
    }
    map.addSource(APPROX_SOURCE, { type: "geojson", data });
    map.addLayer({
      id: "vh-approx-fill",
      type: "fill",
      source: APPROX_SOURCE,
      paint: { "fill-color": MAP_PURPLE, "fill-opacity": 0.12 },
    });
    map.addLayer({
      id: "vh-approx-line",
      type: "line",
      source: APPROX_SOURCE,
      paint: { "line-color": MAP_PURPLE, "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.7 },
    });
  }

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

    map.on("load", () => {
      loadedRef.current = true;
      drawAreas(map, latestRef.current);
    });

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
      loadedRef.current = false;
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
      const masked = !!l.display_address_masked;
      const el = document.createElement("a");
      el.href = listingHref(l);
      if (masked) {
        // Approximate area: white pill in the middle of the shaded circle
        el.className =
          "block rounded-full border-2 border-dashed border-sunday-purple bg-white px-2.5 py-1 text-xs font-bold text-sunday-purple shadow-md transition hover:scale-110";
        el.title = "Approximate area. The seller shares the street address on enquiry.";
        el.setAttribute("aria-label", `${pinPrice(l.asking_price, l.price_text)}, approximate area`);
      } else {
        // Sunday price pins: purple pill with a white edge
        el.className =
          "block rounded-full border-2 border-white bg-sunday-purple px-2.5 py-1 text-xs font-bold text-white shadow-md transition hover:scale-110 hover:bg-blue-700";
      }
      el.textContent = pinPrice(l.asking_price, l.price_text);
      const marker = new maplibregl.Marker({ element: el }).setLngLat([l.lng, l.lat]).addTo(map);
      markersRef.current.push(marker);
    });

    drawAreas(map, listings);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listings, fitToResults]);

  return <div ref={containerRef} className="h-full w-full" />;
}
