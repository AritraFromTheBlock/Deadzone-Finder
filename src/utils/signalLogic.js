/**
 * Signal classification and offline caching utilities
 */

/**
 * Get signal specifications (color, label) based on dBm value.
 * Used by MapView to color-code signal markers.
 *
 * @param {number} signal - Signal strength in dBm
 * @returns {{ color: string, label: string }}
 */
export function getSignalSpecs(signal) {
  const dbm = Number(signal);

  if (dbm <= -105) {
    return { color: "#ef4444", label: "Dead Zone" };
  }
  if (dbm <= -85) {
    return { color: "#f59e0b", label: "Weak Signal" };
  }
  return { color: "#10b981", label: "Strong Signal" };
}

/**
 * Cache a report to localStorage for offline use.
 * Reports are stored as a JSON array under 'deadzone_cache'.
 * They will be synced to Firebase when the user comes back online
 * via syncCachedReports() in firebase.js.
 *
 * @param {object} report - The report data to cache
 */
export function cacheOfflineReport(report) {
  try {
    const cached = JSON.parse(localStorage.getItem("deadzone_cache") || "[]");
    cached.push({
      ...report,
      cachedAt: new Date().toISOString(),
    });
    localStorage.setItem("deadzone_cache", JSON.stringify(cached));
  } catch (err) {
    console.error("Failed to cache offline report:", err);
  }
}
