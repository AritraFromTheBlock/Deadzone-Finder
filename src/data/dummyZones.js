// Generates realistic dead-zone data around the user's actual location
// Offsets are in ~meters converted to lat/lng degrees

const ZONE_TEMPLATES = [
  // ── Strong Signal Zones (Green) ──────────────
  { offset: [0.0008,  0.0005],  signal: -62,  type: "5G",   quality: "Good", label: "Main Road — East Side" },
  { offset: [-0.0003, 0.0010],  signal: -68,  type: "5G",   quality: "Good", label: "Open Ground Area" },
  { offset: [-0.0012, -0.0003], signal: -71,  type: "5G",   quality: "Good", label: "Nearby Junction" },
  { offset: [0.0006,  0.0018],  signal: -74,  type: "5G",   quality: "Good", label: "Residential Block A" },
  { offset: [0.0014,  0.0008],  signal: -70,  type: "5G",   quality: "Good", label: "Market Area" },
  { offset: [-0.0005, 0.0014],  signal: -66,  type: "WiFi", quality: "Good", label: "WiFi Hotspot — Café" },

  // ── Intermediate Signal Zones (Blue) ─────────
  { offset: [-0.0007, 0.0002],  signal: -88,  type: "4G",   quality: "Bad",  label: "Narrow Lane — Behind Shops" },
  { offset: [0.0012,  0.0005],  signal: -92,  type: "4G",   quality: "Bad",  label: "Covered Parking" },
  { offset: [0.0005,  -0.0008], signal: -95,  type: "4G",   quality: "Bad",  label: "Under Bridge Area" },
  { offset: [0.0018,  0.0012],  signal: -86,  type: "4G",   quality: "Bad",  label: "Park — Dense Trees" },
  { offset: [0.0013,  -0.0012], signal: -90,  type: "4G",   quality: "Bad",  label: "Old Building Complex" },

  // ── Dead Zones (Red) ─────────────────────────
  { offset: [-0.0002, 0.0019],  signal: -108, type: "3G",   quality: "Bad",  label: "Basement — Storage Block" },
  { offset: [-0.0010, 0.0007],  signal: -118, type: "3G",   quality: "Bad",  label: "Underground Passage" },
  { offset: [0.0002,  0.0022],  signal: -112, type: "3G",   quality: "Bad",  label: "Elevator Shaft Area" },
  { offset: [-0.0003, -0.0010], signal: -106, type: "3G",   quality: "Bad",  label: "Warehouse — Back Alley" },
];

// Default fallback center (Kolkata area)
const DEFAULT_CENTER = { lat: 22.5726, lng: 88.3639 };

/**
 * Generate dummy zones centered around a specific lat/lng
 */
export function generateZonesAroundLocation(centerLat, centerLng) {
  return ZONE_TEMPLATES.map((z, i) => ({
    id: `d${i + 1}`,
    lat: centerLat + z.offset[0],
    lng: centerLng + z.offset[1],
    signal: z.signal,
    type: z.type,
    quality: z.quality,
    label: z.label,
  }));
}

/**
 * Static fallback — used before live location is available
 */
export const DUMMY_ZONES = generateZonesAroundLocation(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng);
