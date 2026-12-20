/**
 * SolarCook Field-Ready Offline Resilience & Synchronization Engine
 * Designed for low-connectivity rural Global South field deployments
 * (e.g. Sub-Saharan Africa, rural Karnataka/Andhra Pradesh).
 *
 * Provides:
 * 1. Local-first caching of weather feasibility & thermal simulations.
 * 2. Persistent offline meal logging queue (localStorage).
 * 3. Automatic replay / flush of pending meal records upon network reconnection.
 */

const SNAPSHOT_PREFIX = 'solarcook_field_snapshot_';
const PENDING_QUEUE_KEY = 'solarcook_pending_meals_v1';
const LAST_ONLINE_KEY = 'solarcook_last_online_ts';

/**
 * Returns current browser network online status.
 */
export function isOnline() {
  if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    return navigator.onLine;
  }
  return true;
}

/**
 * Generates cache key for a specific location and dish configuration.
 */
function buildSnapshotKey(locationKey = 'bengaluru', dishId = 'rice') {
  const sanitizedLoc = String(locationKey).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return `${SNAPSHOT_PREFIX}${sanitizedLoc}_${dishId}`;
}

/**
 * Caches telemetry snapshot (weather, simulation, impact) into localStorage.
 */
export function cacheTelemetrySnapshot(locationKey, dishId, payload) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = buildSnapshotKey(locationKey, dishId);
    const envelope = {
      cachedAt: new Date().toISOString(),
      locationKey,
      dishId,
      data: payload,
    };
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch (err) {
    console.warn('[OfflineFieldSync] Failed to write cache snapshot:', err);
  }
}

/**
 * Retrieves the latest cached telemetry snapshot for the location and dish.
 */
export function getCachedTelemetrySnapshot(locationKey, dishId) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const key = buildSnapshotKey(locationKey, dishId);
    const item = localStorage.getItem(key);
    if (!item) return null;
    return JSON.parse(item);
  } catch (err) {
    console.warn('[OfflineFieldSync] Failed to read cache snapshot:', err);
    return null;
  }
}

/**
 * Enqueues a meal record when working offline in the field.
 */
export function enqueueOfflineMeal(mealPayload) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const queue = getPendingOfflineMeals();
    const offlineId = `offline_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const queuedRecord = {
      ...mealPayload,
      _offlineId: offlineId,
      _queuedAt: new Date().toISOString(),
      isOfflineQueued: true,
    };
    queue.push(queuedRecord);
    localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(queue));
    return queuedRecord;
  } catch (err) {
    console.error('[OfflineFieldSync] Error enqueuing offline meal:', err);
    return null;
  }
}

/**
 * Returns all pending offline meals waiting to be synced.
 */
export function getPendingOfflineMeals() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[OfflineFieldSync] Error reading offline queue:', err);
    return [];
  }
}

/**
 * Returns count of queued meals pending upload.
 */
export function getPendingOfflineCount() {
  return getPendingOfflineMeals().length;
}

/**
 * Clears all pending offline meals.
 */
export function clearPendingOfflineMeals() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.removeItem(PENDING_QUEUE_KEY);
  } catch (err) {
    console.warn('[OfflineFieldSync] Error clearing offline queue:', err);
  }
}

/**
 * Replays all queued meals against the backend API `logMealApiFn`.
 * Successfully synced records are removed from the queue.
 */
export async function flushPendingOfflineMeals(logMealApiFn) {
  const queue = getPendingOfflineMeals();
  if (!queue.length) return { syncedCount: 0, failedCount: 0 };

  const remaining = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      // Strip internal offline tags before sending to API
      const { _offlineId, _queuedAt, isOfflineQueued, ...apiPayload } = item;
      await logMealApiFn(apiPayload);
      syncedCount += 1;
    } catch (err) {
      console.warn('[OfflineFieldSync] Replay failed for meal item, retaining in queue:', item, err);
      remaining.push(item);
    }
  }

  try {
    if (remaining.length > 0) {
      localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      localStorage.removeItem(PENDING_QUEUE_KEY);
    }
  } catch (e) {
    console.warn('[OfflineFieldSync] Failed to update queue after flush:', e);
  }

  return {
    syncedCount,
    failedCount: remaining.length,
  };
}

/**
 * Registers network event listeners to automatically trigger replay
 * whenever network connectivity is restored.
 */
export function registerAutoSyncListener(logMealApiFn, onSyncedCallback) {
  if (typeof window === 'undefined') return () => {};

  const handleOnline = async () => {
    try {
      localStorage.setItem(LAST_ONLINE_KEY, new Date().toISOString());
      const count = getPendingOfflineCount();
      if (count > 0) {
        const result = await flushPendingOfflineMeals(logMealApiFn);
        if (onSyncedCallback && result.syncedCount > 0) {
          onSyncedCallback(result);
        }
      }
    } catch (err) {
      console.error('[OfflineFieldSync] Auto-sync replay error:', err);
    }
  };

  window.addEventListener('online', handleOnline);

  return () => {
    window.removeEventListener('online', handleOnline);
  };
}
