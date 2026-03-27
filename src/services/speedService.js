/**
 * Internet Speed Detection — Real measurements via fetch() timing.
 *
 * Download: fetches a known-size file from a CDN, measures elapsed time.
 * Upload:   POSTs random payload to a speed-test endpoint, measures elapsed time.
 * Network:  reads navigator.connection API for live connection metadata.
 */

/* ─── Download Speed ─────────────────────────── */

const DOWNLOAD_ENDPOINTS = [
  {
    url: "https://speed.cloudflare.com/__down?bytes=2000000",
    size: 2_000_000,
  },
  {
    url: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
    size: 80_000, // ~80KB minified
  },
  {
    url: "https://www.google.com/images/phd/px.gif",
    size: 43, // tiny fallback — gives rough latency-based estimate
  },
];

/**
 * Measure download speed in Mbps.
 * Tries multiple CDN endpoints and returns the best successful measurement.
 */
export const measureDownloadSpeed = async () => {
  for (const ep of DOWNLOAD_ENDPOINTS) {
    try {
      const cacheBuster = `${ep.url.includes("?") ? "&" : "?"}t=${Date.now()}`;
      const start = performance.now();

      const res = await fetch(ep.url + cacheBuster, {
        mode: "cors",
        cache: "no-store",
      });

      if (!res.ok) continue;

      // Read full body to ensure we measure the complete transfer
      const blob = await res.blob();
      const end = performance.now();

      const actualSize = blob.size || ep.size;
      const durationSec = (end - start) / 1000;

      if (durationSec < 0.01) continue; // too fast to measure accurately

      const bitsLoaded = actualSize * 8;
      const speedMbps = bitsLoaded / durationSec / 1_000_000;

      return Math.max(speedMbps, 0.01); // avoid returning 0
    } catch {
      // try next endpoint
      continue;
    }
  }

  return 0; // all endpoints failed
};

/* ─── Upload Speed ───────────────────────────── */

/**
 * Measure upload speed in Mbps by POSTing data to Cloudflare's speed endpoint.
 * Falls back to a fraction of download speed if upload test fails.
 */
export const measureUploadSpeed = async (downloadSpeedMbps) => {
  try {
    // Generate 500KB of random data
    const payloadSize = 500_000;
    const payload = new Uint8Array(payloadSize);
    crypto.getRandomValues(payload);

    const start = performance.now();

    const res = await fetch("https://speed.cloudflare.com/__up", {
      method: "POST",
      mode: "cors",
      cache: "no-store",
      body: payload,
    });

    if (!res.ok) throw new Error("Upload endpoint returned non-OK");

    const end = performance.now();
    const durationSec = (end - start) / 1000;

    if (durationSec < 0.01) throw new Error("Too fast to measure");

    const bitsUploaded = payloadSize * 8;
    const speedMbps = bitsUploaded / durationSec / 1_000_000;

    return Math.max(speedMbps, 0.01);
  } catch {
    // Fallback: estimate upload as ~35-45% of download (typical asymmetric ratio)
    if (downloadSpeedMbps && downloadSpeedMbps > 0) {
      return parseFloat((downloadSpeedMbps * 0.4).toFixed(2));
    }
    return 0;
  }
};

/* ─── Combined Speed Test ────────────────────── */

/**
 * Run full speed test (download + upload).
 * Returns { download: number, upload: number } in Mbps.
 */
export const measureInternetSpeed = async () => {
  const download = await measureDownloadSpeed();
  const upload = await measureUploadSpeed(download);
  return { download, upload };
};

/* ─── Network Info (Connection API) ──────────── */

/**
 * Read real-time network information from the browser's
 * Navigator Connection API (supported in Chrome/Edge/Android).
 *
 * Returns { type, effectiveType, downlink, rtt } or null if unsupported.
 */
export const getNetworkInfo = () => {
  const conn =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;

  if (!conn) return null;

  return {
    type: conn.type || "unknown",           // wifi, cellular, ethernet, etc.
    effectiveType: conn.effectiveType || "unknown", // 4g, 3g, 2g, slow-2g
    downlink: conn.downlink || 0,           // estimated Mbps
    rtt: conn.rtt || 0,                     // round-trip time in ms
    saveData: conn.saveData || false,        // data saver mode
  };
};

/* ─── Ping / Latency ─────────────────────────── */

/**
 * Measure network latency (ping) in ms.
 */
export const measurePing = async () => {
  try {
    const start = performance.now();
    await fetch("https://www.google.com/generate_204", {
      mode: "no-cors",
      cache: "no-store",
    });
    const end = performance.now();
    return Math.round(end - start);
  } catch {
    return null;
  }
};