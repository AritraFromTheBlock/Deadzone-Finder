import React, { useState } from "react";
import { motion } from "framer-motion";
import { Upload, MapPin, Loader2, CloudOff, Navigation, Crosshair } from "lucide-react";
import { uploadReport } from "../services/firebase";
import { cacheOfflineReport } from "../utils/signalLogic";

export default function ManualInput({ showToast, isOffline, liveLocation }) {
  const [form, setForm] = useState({
    lat: "",
    lng: "",
    type: "5G",
    signal: -100,
    quality: "Bad",
    label: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSync = async (e) => {
    e.preventDefault();

    if (!form.lat || !form.lng) {
      showToast("Please enter valid coordinates or use live location", "error");
      return;
    }

    setSubmitting(true);

    const reportData = {
      lat: parseFloat(form.lat),
      lng: parseFloat(form.lng),
      type: form.type,
      signal: parseInt(form.signal),
      quality: form.quality,
      label: form.label || `Report @ ${parseFloat(form.lat).toFixed(4)}, ${parseFloat(form.lng).toFixed(4)}`,
    };

    if (isOffline) {
      cacheOfflineReport(reportData);
      showToast("Saved offline — will sync when you're back online", "info");
      setSubmitting(false);
      return;
    }

    const result = await uploadReport(reportData);
    if (result.success) {
      showToast("Report synced to Firebase ✓", "success");
      setForm(prev => ({ ...prev, label: "" }));
    } else {
      cacheOfflineReport(reportData);
      showToast("Upload failed — cached locally", "error");
    }
    setSubmitting(false);
  };

  const useMyLocation = () => {
    if (liveLocation) {
      setForm((prev) => ({
        ...prev,
        lat: liveLocation.lat.toFixed(6),
        lng: liveLocation.lng.toFixed(6),
      }));
      showToast("Location auto-filled from GPS", "success");
    } else {
      showToast("Fetching location… Please wait", "info");
    }
  };

  const update = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  return (
    <motion.form
      onSubmit={handleSync}
      className="panel-card manual-input-card"
      whileHover={{ scale: 1.003 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      <div className="manual-input-header">
        <div className="flex items-center gap-2" style={{ color: "var(--accent-emerald)" }}>
          <MapPin size={15} />
          <span className="label-sm">Report Dead Zone</span>
        </div>
        <button
          type="button"
          className="use-location-btn"
          onClick={useMyLocation}
          title="Use my current GPS location"
        >
          <Crosshair size={13} />
          <span>Use GPS</span>
        </button>
      </div>

      <p className="manual-input-subtitle">
        Report a signal issue with location data
      </p>

      {/* Location label */}
      <div className="mb-3">
        <label className="label-xs mb-1 block" style={{ color: "var(--text-muted)" }}>Zone Name (optional)</label>
        <input
          type="text"
          placeholder="e.g. Library Basement"
          value={form.label}
          className="input-dark"
          onChange={(e) => update("label", e.target.value)}
        />
      </div>

      {/* Location (lat, long) */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div>
          <label className="label-xs mb-1 block" style={{ color: "var(--text-muted)" }}>Latitude</label>
          <input
            type="number"
            step="any"
            placeholder="22.9964"
            value={form.lat}
            className="input-dark"
            onChange={(e) => update("lat", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label-xs mb-1 block" style={{ color: "var(--text-muted)" }}>Longitude</label>
          <input
            type="number"
            step="any"
            placeholder="88.4067"
            value={form.lng}
            className="input-dark"
            onChange={(e) => update("lng", e.target.value)}
            required
          />
        </div>
      </div>

      {/* Network type + Quality */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div>
          <label className="label-xs mb-1 block" style={{ color: "var(--text-muted)" }}>Network</label>
          <select
            className="input-dark"
            value={form.type}
            onChange={(e) => update("type", e.target.value)}
          >
            <option value="5G">5G</option>
            <option value="4G">4G LTE</option>
            <option value="3G">3G</option>
            <option value="WiFi">WiFi</option>
          </select>
        </div>
        <div>
          <label className="label-xs mb-1 block" style={{ color: "var(--text-muted)" }}>Quality</label>
          <select
            className="input-dark"
            value={form.quality}
            onChange={(e) => update("quality", e.target.value)}
          >
            <option value="Good">Good</option>
            <option value="Bad">Bad</option>
          </select>
        </div>
      </div>

      {/* Signal strength (dBm) */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <label className="label-xs" style={{ color: "var(--text-muted)" }}>Signal Strength</label>
          <span className="label-xs" style={{ color: getSignalColor(form.signal) }}>
            {form.signal} dBm
          </span>
        </div>
        <input
          type="range"
          min="-120"
          max="-50"
          value={form.signal}
          className="signal-slider"
          onChange={(e) => update("signal", parseInt(e.target.value))}
        />
        <div className="flex justify-between" style={{ fontSize: "0.55rem", color: "var(--text-muted)", fontWeight: 600, marginTop: 2 }}>
          <span>Dead Zone</span>
          <span>Excellent</span>
        </div>
      </div>

      {/* Live Location indicator */}
      {liveLocation && (
        <div className="live-loc-indicator">
          <Navigation size={11} />
          <span>GPS Active: {liveLocation.lat.toFixed(4)}, {liveLocation.lng.toFixed(4)}</span>
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={submitting}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {submitting ? (
          <Loader2 size={15} className="animate-spin" />
        ) : isOffline ? (
          <CloudOff size={15} />
        ) : (
          <Upload size={15} />
        )}
        {submitting ? "Syncing…" : isOffline ? "Save Offline" : "Sync to Firestore"}
      </button>
    </motion.form>
  );
}

function getSignalColor(dbm) {
  if (dbm <= -105) return "#ef4444";
  if (dbm <= -85) return "#f59e0b";
  if (dbm <= -70) return "#f59e0b";
  return "#10b981";
}