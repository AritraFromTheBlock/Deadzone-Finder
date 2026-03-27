import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ShieldAlert,
  MapPin,
  Radio,
  ChevronDown,
  ChevronUp,
  Siren,
  Navigation,
  Signal,
  SignalZero,
  Eye,
} from "lucide-react";

export default function EmergencyMonitor({ reports = [], liveLocation }) {
  const [expanded, setExpanded] = useState(false);

  // Categorise zones
  const { deadZones, weakZones, goodZones, total, threatLevel, threatColor, threatBg, coveragePercent, avgSignal } =
    useMemo(() => {
      const dead = reports.filter((r) => r.signal <= -105);
      const weak = reports.filter((r) => r.signal > -105 && r.signal <= -85);
      const good = reports.filter((r) => r.signal > -85);
      const t = reports.length || 1;

      const avg = reports.length > 0
        ? Math.round(reports.reduce((s, r) => s + r.signal, 0) / reports.length)
        : 0;

      const deadRatio = dead.length / t;
      let level, color, bg;
      if (deadRatio >= 0.4) {
        level = "CRITICAL";
        color = "#ef4444";
        bg = "var(--accent-rose-soft)";
      } else if (deadRatio >= 0.2) {
        level = "HIGH";
        color = "#f97316";
        bg = "rgba(249, 115, 22, 0.08)";
      } else if (dead.length > 0) {
        level = "MODERATE";
        color = "#f59e0b";
        bg = "var(--accent-amber-soft)";
      } else {
        level = "LOW";
        color = "#10b981";
        bg = "var(--accent-emerald-soft)";
      }

      return {
        deadZones: dead,
        weakZones: weak,
        goodZones: good,
        total: reports.length,
        threatLevel: level,
        threatColor: color,
        threatBg: bg,
        coveragePercent: Math.round((good.length / t) * 100),
        avgSignal: avg,
      };
    }, [reports]);

  // Find the nearest dead zone to user's location
  const nearestDead = useMemo(() => {
    if (!liveLocation || deadZones.length === 0) return null;
    let closest = null;
    let minDist = Infinity;
    deadZones.forEach((z) => {
      const dLat = (z.lat - liveLocation.lat) * 111320;
      const dLng = (z.lng - liveLocation.lng) * 111320 * Math.cos((liveLocation.lat * Math.PI) / 180);
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);
      if (dist < minDist) {
        minDist = dist;
        closest = { ...z, distance: Math.round(dist) };
      }
    });
    return closest;
  }, [liveLocation, deadZones]);

  // GPS failure ratio
  const gpsFailurePercent = total > 0 ? Math.round((deadZones.length / total) * 100) : 0;
  const weakPercent = total > 0 ? Math.round((weakZones.length / total) * 100) : 0;

  return (
    <motion.div
      className="panel-card rounded-2xl"
      style={{
        borderLeft: `4px solid ${threatColor}`,
        overflow: "hidden",
      }}
      whileHover={{ scale: 1.003 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      {/* ── Header ────────────────────────── */}
      <div style={{ padding: "1.125rem 1.25rem" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2" style={{ color: threatColor }}>
            <ShieldAlert size={16} className="animate-glow-breathe" />
            <span className="label-sm">Emergency Monitor</span>
          </div>
          <div
            style={{
              padding: "3px 10px",
              borderRadius: 8,
              fontSize: "0.55rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: threatColor,
              background: threatBg,
              border: `1px solid ${threatColor}22`,
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: threatColor,
                animation: threatLevel === "CRITICAL" || threatLevel === "HIGH"
                  ? "glow-breathe 1s ease-in-out infinite"
                  : "none",
              }}
            ></span>
            {threatLevel}
          </div>
        </div>

        {/* ── Threat Overview Grid ────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <ThreatStat
            icon={<SignalZero size={12} />}
            value={deadZones.length}
            label="Dead Zones"
            color="#ef4444"
            bg="var(--accent-rose-soft)"
          />
          <ThreatStat
            icon={<Signal size={12} />}
            value={weakZones.length}
            label="Weak Zones"
            color="#f59e0b"
            bg="var(--accent-amber-soft)"
          />
          <ThreatStat
            icon={<Radio size={12} />}
            value={goodZones.length}
            label="Safe Zones"
            color="#10b981"
            bg="var(--accent-emerald-soft)"
          />
        </div>

        {/* ── Progress Bars ──────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <BarLabel left="GPS Failure Risk" right={`${gpsFailurePercent}%`} rightColor="#ef4444" />
            <div className="progress-bar-track">
              <motion.div
                className="progress-bar-fill"
                style={{ background: "linear-gradient(90deg, #ef4444, #f97316)" }}
                initial={{ width: 0 }}
                animate={{ width: `${gpsFailurePercent}%` }}
                transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
          <div>
            <BarLabel left="Signal Degradation" right={`${weakPercent}%`} rightColor="#f59e0b" />
            <div className="progress-bar-track">
              <motion.div
                className="progress-bar-fill"
                style={{ background: "linear-gradient(90deg, #f59e0b, #fbbf24)" }}
                initial={{ width: 0 }}
                animate={{ width: `${weakPercent}%` }}
                transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
          <div>
            <BarLabel left="Network Coverage" right={`${coveragePercent}%`} rightColor="#10b981" />
            <div className="progress-bar-track">
              <motion.div
                className="progress-bar-fill"
                style={{ background: "linear-gradient(90deg, #10b981, #34d399)" }}
                initial={{ width: 0 }}
                animate={{ width: `${coveragePercent}%` }}
                transition={{ duration: 1, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        </div>

        {/* ── Nearest Dead Zone Alert ───── */}
        {nearestDead && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            style={{
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: 12,
              background: "var(--accent-rose-soft)",
              border: "1px solid rgba(239, 68, 68, 0.15)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: "rgba(239, 68, 68, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Navigation size={14} style={{ color: "#ef4444" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#ef4444",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: 2,
                }}
              >
                Nearest Dead Zone
              </p>
              <p
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {nearestDead.label || "Unknown"}
              </p>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <p style={{ fontSize: "1rem", fontWeight: 800, color: "#ef4444", lineHeight: 1 }}>
                {nearestDead.distance}
              </p>
              <p
                style={{
                  fontSize: "0.5rem",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginTop: 2,
                }}
              >
                meters
              </p>
            </div>
          </motion.div>
        )}

        {/* ── Average Signal ──────────────── */}
        <div
          style={{
            marginTop: 12,
            padding: "8px 12px",
            borderRadius: 10,
            background: "var(--bg-input)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: "0.6rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--text-secondary)",
            }}
          >
            Avg. Signal Strength
          </span>
          <span
            style={{
              fontSize: "0.8rem",
              fontWeight: 800,
              color:
                avgSignal > -85
                  ? "#10b981"
                  : avgSignal > -105
                    ? "#f59e0b"
                    : "#ef4444",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {avgSignal} dBm
          </span>
        </div>

        {/* ── Expand / Collapse toggle ──── */}
        {deadZones.length > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              marginTop: 12,
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              padding: "6px 0",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "none",
              cursor: "pointer",
              fontSize: "0.6rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              transition: "all 0.2s ease",
            }}
          >
            <Eye size={11} />
            {expanded ? "Hide" : "View"} {deadZones.length} Dead Zone{deadZones.length > 1 ? "s" : ""}
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>

      {/* ── Expanded Dead Zone List ────── */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div
              style={{
                borderTop: "1px solid var(--border-subtle)",
                padding: "12px 1.25rem 1.125rem",
              }}
            >
              <p
                style={{
                  fontSize: "0.55rem",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  marginBottom: 10,
                }}
              >
                Detected GPS Failure Zones
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {deadZones.map((z, i) => (
                  <DeadZoneRow key={z.id || `dz-${i}`} zone={z} index={i} liveLocation={liveLocation} />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SOS Alert Strip ────────────── */}
      {(threatLevel === "CRITICAL" || threatLevel === "HIGH") && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            padding: "8px 1.25rem",
            background: "linear-gradient(90deg, rgba(239,68,68,0.1), rgba(249,115,22,0.08))",
            borderTop: "1px solid rgba(239,68,68,0.12)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Siren
            size={13}
            style={{ color: "#ef4444", flexShrink: 0 }}
            className="animate-glow-breathe"
          />
          <p
            style={{
              fontSize: "0.65rem",
              fontWeight: 700,
              color: "#ef4444",
              lineHeight: 1.4,
            }}
          >
            ⚠ Emergency: {deadZones.length} GPS failure zone{deadZones.length > 1 ? "s" : ""}{" "}
            detected — Signal coverage at {coveragePercent}%. Exercise caution in affected areas.
          </p>
        </motion.div>
      )}

      {/* ── Low threat "all clear" ─────── */}
      {threatLevel === "LOW" && (
        <div
          style={{
            padding: "8px 1.25rem",
            background: "var(--accent-emerald-soft)",
            borderTop: "1px solid rgba(16,185,129,0.1)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Radio size={12} className="animate-glow-breathe" style={{ color: "#10b981" }} />
          <p style={{ fontSize: "0.65rem", fontWeight: 600, color: "#10b981" }}>
            All clear — No GPS failure zones detected in this area.
          </p>
        </div>
      )}
    </motion.div>
  );
}

/* ────────────────── Helpers ────────────────── */

function ThreatStat({ icon, value, label, color, bg }) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "8px 4px",
        borderRadius: 10,
        background: bg,
        transition: "background 0.3s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          marginBottom: 4,
          color,
        }}
      >
        {icon}
      </div>
      <p style={{ fontSize: "1.25rem", fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
      <p
        style={{
          fontSize: "0.5rem",
          fontWeight: 700,
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          marginTop: 3,
        }}
      >
        {label}
      </p>
    </div>
  );
}

function BarLabel({ left, right, rightColor }) {
  return (
    <div className="flex justify-between mb-1">
      <span className="label-xs">{left}</span>
      <span className="label-xs" style={{ color: rightColor, fontVariantNumeric: "tabular-nums" }}>
        {right}
      </span>
    </div>
  );
}

function DeadZoneRow({ zone, index, liveLocation }) {
  // Calculate distance if user location available
  let distStr = null;
  if (liveLocation) {
    const dLat = (zone.lat - liveLocation.lat) * 111320;
    const dLng = (zone.lng - liveLocation.lng) * 111320 * Math.cos((liveLocation.lat * Math.PI) / 180);
    const dist = Math.round(Math.sqrt(dLat * dLat + dLng * dLng));
    distStr = dist >= 1000 ? `${(dist / 1000).toFixed(1)}km` : `${dist}m`;
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 10px",
        borderRadius: 10,
        background: "var(--bg-input)",
        transition: "background 0.2s ease",
      }}
    >
      <div
        style={{
          width: 24,
          height: 24,
          borderRadius: 7,
          background: "rgba(239,68,68,0.1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <MapPin size={12} style={{ color: "#ef4444" }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: "0.7rem",
            fontWeight: 700,
            color: "var(--text-primary)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {zone.label || `Zone ${index + 1}`}
        </p>
        <p
          style={{
            fontSize: "0.55rem",
            fontWeight: 600,
            color: "var(--text-muted)",
            marginTop: 1,
          }}
        >
          {zone.signal} dBm · {zone.type || "Unknown"} · {zone.quality || "Bad"}
        </p>
      </div>
      {distStr && (
        <span
          style={{
            fontSize: "0.6rem",
            fontWeight: 700,
            color: "#ef4444",
            flexShrink: 0,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {distStr}
        </span>
      )}
      <AlertTriangle size={12} style={{ color: "#ef4444", opacity: 0.6, flexShrink: 0 }} />
    </motion.div>
  );
}
