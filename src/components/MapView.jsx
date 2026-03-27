import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { getSignalSpecs } from "../utils/signalLogic";
import { Crosshair, Radar, Navigation, Loader2 } from "lucide-react";

const TILE_LIGHT = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_DARK = "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png";

/* ─── Custom Live Location Icon ──────────── */
const createLiveLocationIcon = () => {
  return L.divIcon({
    className: "live-location-marker",
    html: `
      <div class="live-loc-wrapper">
        <div class="live-loc-pulse"></div>
        <div class="live-loc-dot"></div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

/* ─── Heatmap Layer ──────────────────────── */
function HeatLayer({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!points || points.length === 0) return;

    const heatData = points.map((p) => [
      Number(p.lat),
      Number(p.lng),
      Math.min(Math.abs(p.signal) / 100, 1),
    ]);

    const heat = L.heatLayer(heatData, {
      radius: 35,
      blur: 25,
      maxZoom: 19,
      minOpacity: 0.35,
      gradient: {
        0.0: "#10b981",
        0.4: "#f59e0b",
        0.7: "#f59e0b",
        1.0: "#ef4444",
      },
    }).addTo(map);

    return () => map.removeLayer(heat);
  }, [map, points]);

  return null;
}

/* ─── Tile switcher for theme ────────────── */
function TileSwitcher({ theme }) {
  const map = useMap();
  const url = theme === "dark" ? TILE_LIGHT : TILE_DARK;

  useEffect(() => {
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });
    L.tileLayer(url).addTo(map);
  }, [map, url]);

  return null;
}

/* ─── Fly to location helper ─────────────── */
function FlyToLocation({ position, shouldFly }) {
  const map = useMap();
  useEffect(() => {
    if (shouldFly && position) {
      map.flyTo(position, 17, { duration: 1.5 });
    }
  }, [map, position, shouldFly]);
  return null;
}

export default function MapView({ reports = [], loading, theme, liveLocation, locating, onLocateMe }) {
  const DEFAULT_CENTER = [22.5726, 88.3639]; // Kolkata fallback
  const tileUrl = theme === "dark" ? TILE_LIGHT : TILE_DARK;
  const [flyTarget, setFlyTarget] = useState(null);
  const [shouldFly, setShouldFly] = useState(false);
  const hasAutoFlown = useRef(false);

  const counts = useMemo(() => {
    const dead = reports.filter((r) => r.signal <= -105).length;
    const weak = reports.filter((r) => r.signal > -105 && r.signal <= -85).length;
    const good = reports.filter((r) => r.signal > -85).length;
    return { dead, weak, good, total: reports.length };
  }, [reports]);

  // Auto-fly to user's location the first time it's acquired
  useEffect(() => {
    if (liveLocation && !hasAutoFlown.current) {
      hasAutoFlown.current = true;
      setFlyTarget([liveLocation.lat, liveLocation.lng]);
      setShouldFly(true);
      setTimeout(() => setShouldFly(false), 2500);
    }
  }, [liveLocation]);

  const handleLocateClick = useCallback(() => {
    if (onLocateMe) onLocateMe();
    if (liveLocation) {
      setFlyTarget([liveLocation.lat, liveLocation.lng]);
      setShouldFly(true);
      setTimeout(() => setShouldFly(false), 2000);
    }
  }, [onLocateMe, liveLocation]);

  // Update fly target when live location changes after clicking locate
  useEffect(() => {
    if (liveLocation && shouldFly) {
      setFlyTarget([liveLocation.lat, liveLocation.lng]);
    }
  }, [liveLocation, shouldFly]);

  return (
    <div style={{ height: "100%", width: "100%", position: "relative" }}>
      <MapContainer
        center={liveLocation ? [liveLocation.lat, liveLocation.lng] : DEFAULT_CENTER}
        zoom={16}
        zoomControl={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url={tileUrl} />
        <TileSwitcher theme={theme} />
        <HeatLayer points={reports} />
        {flyTarget && <FlyToLocation position={flyTarget} shouldFly={shouldFly} />}

        {/* Signal markers */}
        {reports.map((r, i) => {
          const specs = getSignalSpecs(r.signal);
          return (
            <CircleMarker
              key={r.id || `m-${i}`}
              center={[Number(r.lat), Number(r.lng)]}
              radius={9}
              pathOptions={{
                fillColor: specs.color,
                color: specs.color,
                weight: 2.5,
                fillOpacity: 0.75,
                opacity: 0.9,
              }}
            >
              <Popup>
                <div style={{
                  padding: "16px 18px", minWidth: 200,
                  fontFamily: "'Inter', sans-serif", color: "var(--map-text-primary)",
                }}>
                  {r.label && (
                    <div style={{
                      display: "flex", alignItems: "center", gap: 8, marginBottom: 12,
                      paddingBottom: 10, borderBottom: "1px solid var(--map-border-subtle)",
                    }}>
                      <span style={{
                        width: 28, height: 28, borderRadius: 8,
                        background: `${specs.color}18`, display: "flex",
                        alignItems: "center", justifyContent: "center",
                        fontSize: 14,
                      }}>📍</span>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{r.label}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                    <span style={{
                      width: 10, height: 10, borderRadius: "50%",
                      background: specs.color, display: "inline-block",
                      boxShadow: `0 0 10px ${specs.color}`,
                    }}></span>
                    <span style={{
                      fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                      letterSpacing: "0.08em", color: specs.color,
                    }}>
                      {specs.label}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    <PopupRow label="Signal" value={`${r.signal} dBm`} />
                    <PopupRow label="Network" value={r.type || "—"} />
                    <PopupRow label="Quality" value={r.quality || "—"} />
                    <PopupRow label="Location" value={`${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)}`} small />
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Live location marker */}
        {liveLocation && (
          <>
            <Circle
              center={[liveLocation.lat, liveLocation.lng]}
              radius={liveLocation.accuracy || 30}
              pathOptions={{
                fillColor: "#4285f4",
                fillOpacity: 0.1,
                color: "#4285f4",
                weight: 1,
                opacity: 0.3,
              }}
            />
            <Marker
              position={[liveLocation.lat, liveLocation.lng]}
              icon={createLiveLocationIcon()}
            >
              <Popup>
                <div style={{
                  padding: "14px 16px", minWidth: 180,
                  fontFamily: "'Inter', sans-serif", color: "var(--map-text-primary)",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <Navigation size={14} style={{ color: "#4285f4" }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#4285f4" }}>Your Location</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <PopupRow label="Latitude" value={liveLocation.lat.toFixed(6)} />
                    <PopupRow label="Longitude" value={liveLocation.lng.toFixed(6)} />
                    <PopupRow label="Accuracy" value={`±${Math.round(liveLocation.accuracy || 0)}m`} />
                  </div>
                </div>
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>

      {/* ── Locate Me Button ──────────────── */}
      <button
        onClick={handleLocateClick}
        className="locate-me-btn"
        title="Show my live location"
        style={{ background: "var(--map-panel-bg)", borderColor: "var(--map-border-subtle)" }}
      >
        {liveLocation ? (
          <Crosshair size={18} />
        ) : (
          <Loader2 size={18} className="animate-spin" />
        )}
      </button>

      {/* ── Legend ───────────────────────── */}
      <div className="map-legend">
        <div className="panel-card p-3 rounded-xl" style={{
          backdropFilter: "blur(16px)",
          background: "var(--map-panel-bg)",
          borderColor: "var(--map-border-subtle)",
          transition: "background 0.4s ease, border-color 0.4s ease",
        }}>
          <p className="label-xs" style={{ marginBottom: 8, color: "var(--map-text-secondary)" }}>Signal Zones</p>
          <LegendItem color="#10b981" label="Strong — Good zone" />
          <LegendItem color="#f59e0b" label="Medium — Intermediate" />
          <LegendItem color="#ef4444" label="Dead — No signal" />
          <div style={{
            marginTop: 8, paddingTop: 8,
            borderTop: "1px solid var(--map-border-subtle)",
          }}>
            <LegendItem color="#4285f4" label="Your location" pulse />
          </div>
        </div>
      </div>

      {/* ── Zone Counts Badge ───────────── */}
      {reports.length > 0 && (
        <div className="map-counts-badge">
          <CountBadge count={counts.good} label="Strong" color="#10b981" />
          <Divider />
          <CountBadge count={counts.weak} label="Weak" color="#f59e0b" />
          <Divider />
          <CountBadge count={counts.dead} label="Dead" color="#ef4444" />
        </div>
      )}

      {/* Empty state */}
      {!loading && reports.length === 0 && (
        <div className="empty-state-overlay">
          <Radar size={48} style={{ color: "var(--map-text-muted)", opacity: 0.4 }} />
          <p className="empty-state-text">No reports yet</p>
          <p style={{ fontSize: 11, color: "var(--map-text-muted)", marginTop: 4 }}>
            Submit a report to get started
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="empty-state-overlay">
          <div className="map-spinner"></div>
          <p className="empty-state-text" style={{ marginTop: 14 }}>Loading…</p>
        </div>
      )}
    </div>
  );
}

/* ─── Helpers ─────────────────────────────── */
function PopupRow({ label, value, small }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 11, color: "var(--map-text-muted)", fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: small ? 10 : 11, fontWeight: 700, color: "var(--map-text-primary)" }}>{value}</span>
    </div>
  );
}

function LegendItem({ color, label, pulse }) {
  return (
    <div className="map-legend-item" style={{ marginTop: 4 }}>
      <span
        className="map-legend-dot"
        style={{
          background: color,
          boxShadow: `0 0 6px ${color}`,
          animation: pulse ? "glow-breathe 2s ease-in-out infinite" : "none",
        }}
      ></span>
      {label}
    </div>
  );
}

function CountBadge({ count, label, color }) {
  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ fontSize: 18, fontWeight: 800, color, lineHeight: 1 }}>{count}</p>
      <p style={{ fontSize: 8, fontWeight: 700, color: "var(--map-text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 3 }}>{label}</p>
    </div>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 32, background: "var(--map-border-subtle)" }}></div>;
}