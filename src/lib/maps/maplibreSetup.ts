// Shared MapLibre setup for every map on the site (the /buy map and the
// pin picker in the listing wizard).
import * as maplibregl from "maplibre-gl";

// MapLibre draws the map in a background "worker" (maplibre-gl v6 uses a
// module worker). Next.js can't load the worker that MapLibre points to
// inside node_modules (the browser gets a web page instead of a script, so
// the map stays blank). We serve MapLibre's own worker files from
// /public/maplibre instead. Re-copy them there after upgrading maplibre-gl.
const WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";

let workerSet = false;
export function ensureMaplibreWorker() {
  if (workerSet || typeof window === "undefined") return;
  const ml = maplibregl as unknown as { setWorkerUrl?: (url: string) => void; workerUrl?: string };
  if (typeof ml.setWorkerUrl === "function") ml.setWorkerUrl(WORKER_URL);
  else ml.workerUrl = WORKER_URL;
  workerSet = true;
}

// LINZ Basemaps vector style - Topographic, NZ-hosted, free.
// Register at https://basemaps.linz.govt.nz/ to get an API key.
export function linzStyleUrl(): string {
  const key = process.env.NEXT_PUBLIC_LINZ_API_KEY;
  if (!key) {
    console.warn(
      "[maps] NEXT_PUBLIC_LINZ_API_KEY is not set. " + "Get a free key at https://basemaps.linz.govt.nz/"
    );
  }
  return `https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=${key ?? ""}`;
}

// Sunday purple, for things drawn by MapLibre itself (not Tailwind classes)
export const MAP_PURPLE = "#6d28d9";

/** A circle of the given radius (metres) as a GeoJSON polygon ring. */
export function circleRing(lng: number, lat: number, radiusM: number, steps = 48): [number, number][] {
  const ring: [number, number][] = [];
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ring.push([lng + dLng * Math.sin(a), lat + dLat * Math.cos(a)]);
  }
  return ring;
}
