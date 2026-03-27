import React from "react";
import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";

export default function PredictionCard({ reports }) {
  const deadCount = reports.filter((r) => r.signal <= -105).length;
  const weakCount = reports.filter((r) => r.signal > -105 && r.signal <= -85).length;
  const goodCount = reports.filter((r) => r.signal > -85).length;
  const total = reports.length || 1;

  const coverage = Math.round((goodCount / total) * 100);

  return (
    <div className="space-y-3">
      {/* Final Target: Zone Counts */}
      <motion.div
        className="panel-card p-5 rounded-2xl"
        style={{ borderLeft: "4px solid var(--accent-emerald)" }}
        whileHover={{ scale: 1.003 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <p className="label-sm mb-3" style={{ color: "var(--accent-emerald)" }}>
          AOT Campus — Zone Summary
        </p>
        <div className="grid grid-cols-3 gap-2">
          <ZoneStat count={goodCount} label="Strong" color="#10b981" bg="var(--accent-emerald-soft)" sub="Green" />
          <ZoneStat count={weakCount} label="Weak" color="#f59e0b" bg="var(--accent-amber-soft)" sub="Yellow" />
          <ZoneStat count={deadCount} label="Dead" color="#ef4444" bg="var(--accent-rose-soft)" sub="Red" />
        </div>
      </motion.div>


      {/* Task 10: GPS + Emergency Failure Detection */}
      <motion.div
        className="panel-card p-5 rounded-2xl glow-rose"
        whileHover={{ scale: 1.003 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2" style={{ color: "var(--accent-rose)" }}>
            <ShieldAlert size={16} />
            <span className="label-sm">GPS + Emergency</span>
          </div>
          <span className="status-dot" style={{ background: "var(--accent-rose)", animation: "glow-breathe 1.5s ease-in-out infinite" }}></span>
        </div>

        <div className="space-y-3">
          {/* GPS Failure Zones */}
          <div>
            <BarLabel left="GPS Failure Zones" right={`${deadCount} active`} rightColor="var(--accent-rose)" />
            <div className="progress-bar-track">
              <motion.div
                className="progress-bar-fill bg-gradient-to-r from-rose-500 to-rose-400"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((deadCount / total) * 100, 100)}%` }}
                transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          {/* Coverage Health */}
          <div>
            <BarLabel left="Network Coverage" right={`${coverage}%`} rightColor="var(--accent-emerald)" />
            <div className="progress-bar-track">
              <motion.div
                className="progress-bar-fill bg-gradient-to-r from-emerald-500 to-emerald-400"
                initial={{ width: 0 }}
                animate={{ width: `${coverage}%` }}
                transition={{ duration: 1, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          {deadCount > 0 && (
            <p style={{ fontSize: "0.75rem", color: "var(--accent-rose)", fontStyle: "italic", opacity: 0.85, lineHeight: 1.5 }}>
              ⚠ Emergency: {deadCount} GPS failure zone{deadCount > 1 ? "s" : ""} detected on campus.
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Helpers ────────────────────────────────── */
function ZoneStat({ count, label, color, bg, sub }) {
  return (
    <div style={{
      textAlign: "center", padding: "0.625rem 0.25rem", borderRadius: "0.75rem",
      background: bg, transition: "background 0.3s ease",
    }}>
      <p style={{ fontSize: "1.5rem", fontWeight: 800, color, lineHeight: 1 }}>{count}</p>
      <p className="label-xs" style={{ marginTop: 4, color }}>{label}</p>
      <p style={{ fontSize: "0.55rem", color: "var(--text-muted)", fontWeight: 600, marginTop: 2 }}>({sub})</p>
    </div>
  );
}

function BarLabel({ left, right, rightColor }) {
  return (
    <div className="flex justify-between mb-1">
      <span className="label-xs">{left}</span>
      <span className="label-xs" style={{ color: rightColor }}>{right}</span>
    </div>
  );
}