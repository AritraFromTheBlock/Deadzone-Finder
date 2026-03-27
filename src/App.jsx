import React, { useState, useEffect, useCallback, useMemo, useRef, createContext, useContext } from "react";
import { subscribeToReports, syncCachedReports } from "./services/firebase";
import { cacheOfflineReport } from "./utils/signalLogic";
import { DUMMY_ZONES, generateZonesAroundLocation } from "./data/dummyZones";
import MapView from "./components/MapView";
import StatusPanel from "./components/StatusPanel";
import ManualInput from "./components/ManualInput";
import PredictionCard from "./components/PredictionCard";
import EmergencyMonitor from "./components/EmergencyMonitor";

import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi,
  WifiOff,
  Clock,
  Radio,
  Sun,
  Moon,
  Database,
  Navigation,
} from "lucide-react";
import "./App.css";

/* ─── Theme Context ──────────────────────────── */
export const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

/* ─── Toast Container ────────────────────────── */
function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className={`toast toast-${t.type}`}
          >
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [firebaseReports, setFirebaseReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [toasts, setToasts] = useState([]);
  const [clock, setClock] = useState(new Date());
  const [theme, setTheme] = useState(() => localStorage.getItem("dz-theme") || "dark");
  const [liveLocation, setLiveLocation] = useState(null);
  const [locating, setLocating] = useState(true);
  const locationAcquired = useRef(false);

  // Task 6: Real-Time Sync Status
  const [syncStatus, setSyncStatus] = useState({
    connected: false,
    lastSync: null,
    docCount: 0,
    changes: [],
  });

  // ── Dummy zones that follow the user's location ──
  const [localZones, setLocalZones] = useState(DUMMY_ZONES);

  // Once we get the user's real location, regenerate zones around them
  useEffect(() => {
    if (liveLocation && !locationAcquired.current) {
      locationAcquired.current = true;
      const zones = generateZonesAroundLocation(liveLocation.lat, liveLocation.lng);
      setLocalZones(zones);
    }
  }, [liveLocation]);

  // Merge local dummy zones + Firebase reports
  const allReports = useMemo(() => {
    return [...localZones, ...firebaseReports];
  }, [localZones, firebaseReports]);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("dz-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Toast
  const showToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  // ── Live Geolocation — robust with fallback ──────
  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn("Geolocation not supported");
      setLocating(false);
      return;
    }

    // Try high-accuracy first
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setLiveLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        });
        setLocating(false);
      },
      (err) => {
        console.warn("High-accuracy geolocation error:", err.message);
        // Fallback: try without high accuracy
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLiveLocation({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              timestamp: pos.timestamp,
            });
            setLocating(false);
          },
          (err2) => {
            console.warn("Fallback geolocation error:", err2.message);
            setLocating(false);
          },
          { enableHighAccuracy: false, timeout: 30000, maximumAge: 60000 }
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );

    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      showToast("Geolocation not supported on this browser", "error");
      return;
    }

    setLocating(true);
    showToast("Finding your location…", "info");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        };
        setLiveLocation(loc);
        setLocating(false);

        // Regenerate zones around the new location
        if (!locationAcquired.current) {
          locationAcquired.current = true;
          setLocalZones(generateZonesAroundLocation(loc.lat, loc.lng));
        }

        showToast(`Located! ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`, "success");
      },
      (err) => {
        showToast(`Location error: ${err.message}`, "error");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
    );
  }, [showToast]);

  // Task 6: Firebase real-time sync with onSnapshot + sync status tracking
  useEffect(() => {
    const unsubscribe = subscribeToReports(
      (data, changes) => {
        setFirebaseReports(data);
        setLoading(false);

        // Show toast for live updates from other users (not initial load)
        if (changes && changes.length > 0) {
          const added = changes.filter((c) => c.type === "added");
          if (added.length > 0 && data.length > 0 && firebaseReports.length > 0) {
            showToast(`🔴 ${added.length} new report(s) synced live`, "success");
          }
        }
      },
      // Sync status callback
      (status) => {
        setSyncStatus(status);
      }
    );

    const goOnline = async () => {
      setIsOffline(false);
      showToast("Back online — syncing data", "success");

      // Task 6: Flush cached offline reports to Firebase
      const result = await syncCachedReports((progress) => {
        showToast(`Syncing ${progress.synced}/${progress.total} cached reports…`, "info");
      });

      if (result.synced > 0) {
        showToast(`✓ ${result.synced} cached report(s) synced to Firebase`, "success");
      }
      if (result.failed > 0) {
        showToast(`⚠ ${result.failed} report(s) failed to sync`, "error");
      }
    };
    const goOffline = () => {
      setIsOffline(true);
      showToast("You are offline — data cached locally", "error");
      setSyncStatus((prev) => ({ ...prev, connected: false }));
    };

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      unsubscribe();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [showToast]);

  const timeStr = clock.toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
  });

  const stagger = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
  };
  const fadeUp = {
    hidden: { opacity: 0, y: 14 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className="app-layout font-sans">
        {/* ── SIDEBAR ────────────────────────── */}
        <motion.div
          className="sidebar-panel"
          variants={stagger}
          initial="hidden"
          animate="visible"
        >
          {/* Header */}
          <motion.header variants={fadeUp} className="sidebar-header">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="app-logo">
                  <Radio size={20} color="#fff" />
                </div>
                <div>
                  <h1 className="app-title">
                    Dead Zone <span className="text-gradient-emerald">Finder</span>
                  </h1>
                  <p className="app-subtitle">TEAM 99 · TETRAVERSE · AOT</p>
                </div>
              </div>
              <button
                onClick={toggleTheme}
                className="theme-toggle"
                aria-label="Toggle theme"
                title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              >
                <div className="theme-toggle-knob">
                  {theme === "light" ? (
                    <Sun size={13} color="#f59e0b" strokeWidth={2.5} />
                  ) : (
                    <Moon size={13} color="#94a3b8" strokeWidth={2.5} />
                  )}
                </div>
              </button>
            </div>
          </motion.header>

          {/* Status bar */}
          <motion.div variants={fadeUp} className="status-bar">
            <span className="status-bar-item">
              <Clock size={12} /> {timeStr}
            </span>
            <span
              className="status-bar-item"
              style={{ color: isOffline ? "var(--accent-rose)" : "var(--accent-emerald)" }}
            >
              {isOffline ? <WifiOff size={12} /> : <Wifi size={12} />}
              {isOffline ? "Offline" : "Live"}
            </span>
            <span className="status-bar-item" style={{
              color: liveLocation ? "#4285f4" : locating ? "var(--accent-amber)" : "var(--text-muted)"
            }}>
              <Navigation size={11} />
              {liveLocation ? "GPS Active" : locating ? "Locating…" : "No GPS"}
            </span>
          </motion.div>

          {/* Status Panel — now receives syncStatus for Task 6 */}
          <motion.div variants={fadeUp}>
            <StatusPanel syncStatus={syncStatus} />
          </motion.div>

          {/* Emergency Monitor */}
          <motion.div variants={fadeUp}>
            <EmergencyMonitor reports={allReports} liveLocation={liveLocation} />
          </motion.div>

          {/* Manual Data Input */}
          <motion.div variants={fadeUp}>
            <ManualInput showToast={showToast} isOffline={isOffline} liveLocation={liveLocation} />
          </motion.div>

          {/* Zone Summary + GPS Emergency */}
          <motion.div variants={fadeUp}>
            <PredictionCard reports={allReports} />
          </motion.div>

          {/* Data source footer */}
          <motion.div variants={fadeUp} className="data-footer">
            <Database size={10} />
            {localZones.length} local + {firebaseReports.length} cloud = {allReports.length} zones
          </motion.div>
        </motion.div>

        {/* ── MAP ──────────────────────────────── */}
        <motion.div
          className="map-panel"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          <MapView
            reports={allReports}
            loading={loading}
            theme={theme}
            liveLocation={liveLocation}
            locating={locating}
            onLocateMe={handleLocateMe}
          />
        </motion.div>
      </div>

      <ToastContainer toasts={toasts} />
    </ThemeContext.Provider>
  );
}