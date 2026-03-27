import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  onSnapshot,
  query,
  orderBy,
  addDoc,
  serverTimestamp,
  GeoPoint,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQm5k8eHAXlzYHBe8rvPRfuyhI0Lhc75k",
  authDomain: "connectiq-fe53d.firebaseapp.com",
  projectId: "connectiq-fe53d",
  storageBucket: "connectiq-fe53d.firebasestorage.app",
  messagingSenderId: "216308721098",
  appId: "1:216308721098:web:986d71695c194b92011b33",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

/**
 * Task 6: Real-Time Data Sync
 * Subscribe to real-time reports from Firestore using onSnapshot.
 * The callback receives the full data array AND change metadata
 * so the UI can show live updates on the map instantly.
 */
export const subscribeToReports = (callback, onSyncStatus) => {
  const q = query(collection(db, "reports"), orderBy("timestamp", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          lat: d.lat,
          lng: d.lng,
          signal: d.signal,
          type: d.type || "5G",
          quality: d.quality || "Bad",
          label: d.label || "",
          timestamp: d.timestamp,
        };
      });

      // Track change types for live sync indicator
      const changes = snapshot.docChanges().map((change) => ({
        type: change.type, // 'added', 'modified', 'removed'
        id: change.doc.id,
      }));

      callback(data, changes);

      // Report sync status: connected & listening
      if (onSyncStatus) {
        onSyncStatus({
          connected: true,
          lastSync: new Date(),
          docCount: data.length,
          changes,
        });
      }
    },
    (error) => {
      console.error("Firebase subscription error:", error);
      callback([], []);

      if (onSyncStatus) {
        onSyncStatus({
          connected: false,
          error: error.message,
          lastSync: null,
          docCount: 0,
          changes: [],
        });
      }
    }
  );
};

/**
 * Upload a dead-zone report to Firestore
 * Saves lat, lng as individual fields AND a GeoPoint for geospatial queries
 */
export const uploadReport = async (report) => {
  try {
    const lat = parseFloat(report.lat);
    const lng = parseFloat(report.lng);

    const docRef = await addDoc(collection(db, "reports"), {
      lat,
      lng,
      geopoint: new GeoPoint(lat, lng),
      signal: parseInt(report.signal),
      type: report.type || "5G",
      quality: report.quality || "Bad",
      label: report.label || `Report @ ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      timestamp: serverTimestamp(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Upload error:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Task 6: Sync cached offline reports to Firebase when back online.
 * Reads from localStorage, uploads each one, and clears the cache.
 */
export const syncCachedReports = async (onProgress) => {
  const cached = JSON.parse(localStorage.getItem("deadzone_cache") || "[]");
  if (cached.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;
  const remaining = [];

  for (const report of cached) {
    try {
      const result = await uploadReport(report);
      if (result.success) {
        synced++;
        if (onProgress) onProgress({ synced, total: cached.length });
      } else {
        failed++;
        remaining.push(report);
      }
    } catch {
      failed++;
      remaining.push(report);
    }
  }

  // Keep only failed ones in cache
  if (remaining.length > 0) {
    localStorage.setItem("deadzone_cache", JSON.stringify(remaining));
  } else {
    localStorage.removeItem("deadzone_cache");
  }

  return { synced, failed };
};

/**
 * Save a live location ping to Firestore (for tracking purposes)
 */
export const saveLocationPing = async (lat, lng, accuracy) => {
  try {
    await addDoc(collection(db, "location_pings"), {
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      geopoint: new GeoPoint(parseFloat(lat), parseFloat(lng)),
      accuracy: accuracy || 0,
      timestamp: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error("Location ping error:", error);
    return { success: false, error: error.message };
  }
};