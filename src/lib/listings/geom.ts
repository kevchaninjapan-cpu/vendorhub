import "server-only";

// Helpers for a listing's saved map point (the geom column).

export type LatLng = { lat: number; lng: number };

// Supabase returns the geom column as hex "EWKB" text (or GeoJSON in some
// setups). This pulls out the latitude and longitude from either.
export function pointFromGeom(g: unknown): LatLng | null {
  try {
    if (g && typeof g === "object") {
      const c = (g as { coordinates?: unknown }).coordinates;
      if (Array.isArray(c) && typeof c[0] === "number" && typeof c[1] === "number") {
        return { lng: c[0], lat: c[1] };
      }
      return null;
    }
    if (typeof g !== "string" || !/^[0-9a-fA-F]+$/.test(g) || g.length < 42) return null;
    const b = Buffer.from(g, "hex");
    const le = b[0] === 1;
    const type = le ? b.readUInt32LE(1) : b.readUInt32BE(1);
    if ((type & 0xff) !== 1) return null; // not a point
    const off = 5 + (type & 0x20000000 ? 4 : 0); // skip the SRID if present
    const lng = le ? b.readDoubleLE(off) : b.readDoubleBE(off);
    const lat = le ? b.readDoubleLE(off + 8) : b.readDoubleBE(off + 8);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}

/** Straight-line distance between two points, in metres. */
export function distanceMetres(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Roughly inside New Zealand (main islands, Stewart Island and the Chathams). */
export function isInNz(p: LatLng): boolean {
  return p.lat >= -48 && p.lat <= -34 && ((p.lng >= 165 && p.lng <= 179) || (p.lng >= -177 && p.lng <= -176));
}
