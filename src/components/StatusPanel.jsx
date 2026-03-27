import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Gauge,
  Activity,
  Wifi,
  ArrowDown,
  ArrowUp,
  Radio,
  CloudOff,
  RefreshCw,
  Zap,
} from "lucide-react";
import {
  measureInternetSpeed,
  getNetworkInfo,
  measurePing,
} from "../services/speedService";

export default function StatusPanel({ syncStatus }) {
  const [downloadSpeed, setDownloadSpeed] = useState(null);
  const [uploadSpeed, setUploadSpeed] = useState(null);
  const [ping, setPing] = useState(null);
  const [measuring, setMeasuring] = useState(false);
  const [lastTestTime, setLastTestTime] = useState(null);
  const [networkInfo, setNetworkInfo] = useState(null);

  const runSpeedTest = useCallback(async () => {
    if (measuring) return; // prevent concurrent tests
    setMeasuring(true);
    try {
      // Run ping in parallel with speed test
      const [speedResult, pingResult] = await Promise.all([
        measureInternetSpeed(),
        measurePing(),
      ]);

      setDownloadSpeed(
        typeof speedResult === "object"
          ? speedResult.download
          : parseFloat(speedResult)
      );
      setUploadSpeed(
        typeof speedResult === "object"
          ? speedResult.upload
          : parseFloat(speedResult) * 0.4
      );
      setPing(pingResult);
      setLastTestTime(new Date());
    } catch {
      setDownloadSpeed(0);
      setUploadSpeed(0);
      setPing(null);
    }
    setMeasuring(false);
  }, [measuring]);

  // Run speed test on mount + every 60s
  useEffect(() => {
    runSpeedTest();
    const id = setInterval(runSpeedTest, 60000);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Read network info on mount + listen for changes
  useEffect(() => {
    const updateNetInfo = () => {
      const info = getNetworkInfo();
      setNetworkInfo(info);
    };

    updateNetInfo();

    const conn =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;

    if (conn) {
      conn.addEventListener("change", updateNetInfo);
      return () => conn.removeEventListener("change", updateNetInfo);
    }
  }, []);

  const speedLabel = (s) => {
    if (s === null) return { text: "Testing…", color: "var(--text-muted)" };
    if (s >= 50)
      return { text: "Excellent", color: "#10b981" };
    if (s >= 20)
      return { text: "Very Good", color: "#10b981" };
    if (s >= 5)
      return { text: "Good", color: "#f59e0b" };
    if (s >= 1)
      return { text: "Fair", color: "#f59e0b" };
    return { text: "Slow", color: "#ef4444" };
  };

  const sp = speedLabel(downloadSpeed);

  const isConnected = syncStatus?.connected;
  const lastSync = syncStatus?.lastSync;
  const docCount = syncStatus?.docCount || 0;

  const timeSince = (date) => {
    if (!date) return "Never";
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 5) return "Just now";
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  // Update "time since" display every second
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Determine connection type to display
  const connectionType = networkInfo
    ? networkInfo.effectiveType?.toUpperCase() || networkInfo.type?.toUpperCase() || "Unknown"
    : navigator.onLine
      ? "Online"
      : "Offline";

  const connectionLabel = networkInfo
    ? `${networkInfo.type !== "unknown" ? networkInfo.type.charAt(0).toUpperCase() + networkInfo.type.slice(1) : ""} ${networkInfo.effectiveType ? `(${networkInfo.effectiveType.toUpperCase()})` : ""}`.trim()
    : navigator.onLine ? "Connected" : "Disconnected";

  return (
    <div className="space-y-3">
      {/* Real-Time Data Sync Status */}
      <motion.div
        className="panel-card p-4 rounded-2xl"
        style={{
          borderLeft: `3px solid ${isConnected ? "#10b981" : "#ef4444"}`,
        }}
        whileHover={{ scale: 1.01 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <div className="flex items-center gap-2 mb-3">
          {isConnected ? (
            <Radio
              size={14}
              style={{ color: "#10b981" }}
              className="animate-glow-breathe"
            />
          ) : (
            <CloudOff size={14} style={{ color: "#ef4444" }} />
          )}
          <span className="label-xs" style={{ color: isConnected ? "#10b981" : "#ef4444" }}>
            Real-Time Sync
          </span>
        </div>

        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {/* Sync status indicator */}
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <span
                className={isConnected ? "status-dot status-dot-live" : "status-dot"}
                style={!isConnected ? { background: "#ef4444" } : {}}
              ></span>
              <span style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: isConnected ? "#10b981" : "#ef4444",
              }}>
                {isConnected ? "Connected" : "Disconnected"}
              </span>
            </div>
            <p style={{
              fontSize: "0.6rem",
              fontWeight: 600,
              color: "var(--text-secondary)",
              marginBottom: 2,
            }}>
              Firebase onSnapshot listener active
            </p>
            <p style={{
              fontSize: "0.6rem",
              fontWeight: 600,
              color: "var(--text-secondary)",
            }}>
              Last sync: <span style={{ color: isConnected ? "#10b981" : "var(--text-muted)" }}>{timeSince(lastSync)}</span>
            </p>
          </div>

          {/* Doc count */}
          <div style={{ textAlign: "center" }}>
            <p style={{
              fontSize: 22,
              fontWeight: 800,
              color: "var(--text-primary)",
              lineHeight: 1,
            }}>
              {docCount}
            </p>
            <p style={{
              fontSize: "0.5rem",
              fontWeight: 700,
              color: "var(--text-secondary)",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginTop: 4,
            }}>
              Cloud Docs
            </p>
          </div>
        </div>
      </motion.div>

      {/* Internet Speed — Real Measurement */}
      <motion.div
        className="panel-card p-4 rounded-2xl glow-amber"
        whileHover={{ scale: 1.01 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2" style={{ color: "var(--accent-amber)" }}>
            <Gauge size={14} />
            <span className="label-xs">Internet Speed</span>
          </div>
          <button
            onClick={runSpeedTest}
            disabled={measuring}
            style={{
              background: "none",
              border: "1px solid var(--border-subtle)",
              borderRadius: 8,
              padding: "4px 8px",
              cursor: measuring ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: "0.55rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              transition: "all 0.2s ease",
              opacity: measuring ? 0.5 : 1,
            }}
            title="Re-run speed test"
          >
            <RefreshCw
              size={10}
              style={{
                animation: measuring ? "spin 1s linear infinite" : "none",
              }}
            />
            {measuring ? "Testing…" : "Retest"}
          </button>
        </div>

        {downloadSpeed === null && measuring ? (
          <>
            <div className="animate-skeleton h-7 w-24 mb-1"></div>
            <div className="animate-skeleton h-3 w-16 mt-1"></div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {/* Download */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <ArrowDown size={11} style={{ color: "#10b981" }} />
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>Download</span>
                </div>
                <p style={{
                  fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)",
                  lineHeight: 1, fontVariantNumeric: "tabular-nums",
                }}>
                  {downloadSpeed !== null ? downloadSpeed.toFixed(1) : "—"}
                  <span style={{ fontSize: "0.55rem", fontWeight: 500, marginLeft: 3, color: "var(--text-secondary)" }}>Mbps</span>
                </p>
              </div>

              {/* Upload */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <ArrowUp size={11} style={{ color: "#6366f1" }} />
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>Upload</span>
                </div>
                <p style={{
                  fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)",
                  lineHeight: 1, fontVariantNumeric: "tabular-nums",
                }}>
                  {uploadSpeed !== null ? (typeof uploadSpeed === "number" ? uploadSpeed.toFixed(1) : uploadSpeed) : "—"}
                  <span style={{ fontSize: "0.55rem", fontWeight: 500, marginLeft: 3, color: "var(--text-secondary)" }}>Mbps</span>
                </p>
              </div>

              {/* Ping */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <Zap size={11} style={{ color: "#06b6d4" }} />
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>Ping</span>
                </div>
                <p style={{
                  fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)",
                  lineHeight: 1, fontVariantNumeric: "tabular-nums",
                }}>
                  {ping !== null ? ping : "—"}
                  <span style={{ fontSize: "0.55rem", fontWeight: 500, marginLeft: 3, color: "var(--text-secondary)" }}>ms</span>
                </p>
              </div>
            </div>

            {/* Speed quality bar + label */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              marginTop: 10, paddingTop: 8,
              borderTop: "1px solid var(--border-subtle)",
            }}>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: sp.color }}>
                {sp.text}
              </span>
              {lastTestTime && (
                <span style={{
                  fontSize: "0.5rem", fontWeight: 600, color: "var(--text-secondary)",
                  letterSpacing: "0.05em",
                }}>
                  Tested {timeSince(lastTestTime)}
                </span>
              )}
            </div>
          </>
        )}
      </motion.div>

      {/* Signal Strength + Network Type */}
      <div className="grid grid-cols-2 gap-3">
        <motion.div
          className="panel-card p-4 rounded-2xl glow-cyan"
          whileHover={{ scale: 1.02 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <div className="flex items-center gap-2 mb-3" style={{ color: "var(--accent-cyan)" }}>
            <Activity size={14} />
            <span className="label-xs">Signal</span>
          </div>
          <p style={{
            fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)",
            lineHeight: 1, fontVariantNumeric: "tabular-nums",
          }}>
            {networkInfo?.rtt
              ? `${networkInfo.rtt}`
              : "—"}
            <span style={{ fontSize: "0.55rem", fontWeight: 500, marginLeft: 3, color: "var(--text-secondary)" }}>
              {networkInfo?.rtt ? "ms RTT" : ""}
            </span>
          </p>
          <p style={{
            fontSize: "0.65rem", fontWeight: 700, marginTop: 4,
            color: networkInfo?.rtt
              ? networkInfo.rtt < 50 ? "#10b981"
                : networkInfo.rtt < 150 ? "#f59e0b"
                : "#ef4444"
              : "var(--text-muted)",
          }}>
            {networkInfo?.rtt
              ? networkInfo.rtt < 50 ? "Strong"
                : networkInfo.rtt < 150 ? "Medium"
                : "Weak"
              : "No Data"}
          </p>
        </motion.div>

        <motion.div
          className="panel-card p-4 rounded-2xl"
          whileHover={{ scale: 1.02 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <div className="flex items-center gap-2 mb-3" style={{ color: "var(--accent-indigo)" }}>
            <Wifi size={14} />
            <span className="label-xs">Network</span>
          </div>
          <p style={{
            fontSize: "1rem", fontWeight: 800, color: "var(--text-primary)", lineHeight: 1,
          }}>
            {networkInfo
              ? networkInfo.effectiveType?.toUpperCase() || "—"
              : navigator.onLine ? "Online" : "Offline"}
          </p>
          {networkInfo?.type && networkInfo.type !== "unknown" && (
            <p style={{
              fontSize: "0.55rem", fontWeight: 600, color: "var(--text-secondary)",
              marginTop: 4, textTransform: "capitalize",
            }}>
              via {networkInfo.type}
            </p>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            <span
              className="status-dot"
              style={{
                background: navigator.onLine ? "#10b981" : "#ef4444",
                boxShadow: navigator.onLine ? "0 0 6px #10b981" : "0 0 6px #ef4444",
                animation: navigator.onLine ? "glow-breathe 2s ease-in-out infinite" : "none",
              }}
            ></span>
            <span style={{ fontSize: "0.6rem", fontWeight: 600, color: navigator.onLine ? "#10b981" : "#ef4444" }}>
              {navigator.onLine ? "Connected" : "Disconnected"}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}