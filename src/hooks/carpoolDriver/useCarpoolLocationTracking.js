import { useEffect } from "react";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { useApi } from "_api";
import { bufferPing, flushBuffer } from "_utils/carpoolLocationBuffer";
import { TASKS, startTask, stopTask, readContext, liveContextOrStop } from "_utils/backgroundLocation";
import { t2 } from "_utils/lang";

const TASK_CARPOOL_DRIVER_LOCATION = TASKS.CARPOOL_DRIVER;
const BUFFER_KEY = "@mamdoo-carpool-driver-location-buffer";

// The GPS trace that makes automatic dispute adjudication possible (no-show and
// lateness contests, per lib/carpool/adjudication.js on the server). Modelled
// directly on the ride-hailing background task in hooks/partner/useLocation.js —
// same startLocationUpdatesAsync + TaskManager shape — but deliberately a
// separate task and a separate buffer: this one runs only for the duration of a
// carpool trip, not continuously while a driver is online, and it batches
// through carpool/recordLocation rather than sending one fix at a time.
//
// TaskManager.defineTask runs at module load, before any component exists, so
// the callback cannot close over hook state: it reads `request` (set by the hook
// on every render) and the trip context stored by utils/backgroundLocation.
let request = null;

const TRIP_MAX_HOURS = 4;

// Stops tracking now (after "Terminer", or when no trip is running) and sends
// whatever is still buffered.
export const stopCarpoolDriverTracking = async () => {
  const context = await readContext(TASK_CARPOOL_DRIVER_LOCATION);
  await stopTask(TASK_CARPOOL_DRIVER_LOCATION);
  if (context?.tripId && request) {
    await flushBuffer(BUFFER_KEY, (pings) => postPings(pings, context.tripId)).catch(() => {});
  }
};

// Tracks only while the trip is in progress. Leaving the screen does not stop
// it (the trip still runs); the trip ending, the stored end time passing, or the
// app-wide sweep (utils/backgroundLocation) does.
export default function useCarpoolLocationTracking({ active, tripId, departureAt }) {
  const getRequest = useApi();
  request = getRequest;

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== Location.PermissionStatus.GRANTED) return;
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status !== Location.PermissionStatus.GRANTED || cancelled) return;

      const from = departureAt ? new Date(departureAt).getTime() : Date.now();
      await startTask(
        TASK_CARPOOL_DRIVER_LOCATION,
        {
          accuracy: Location.Accuracy.Balanced,
          activityType: Location.ActivityType.AutomotiveNavigation,
          timeInterval: 15000,
          distanceInterval: 20,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: t2("locationService.carpoolTitle"),
            notificationBody: t2("locationService.carpoolDriverBody"),
          },
        },
        { tripId: String(tripId), until: new Date(Math.max(from, Date.now()) + TRIP_MAX_HOURS * 3600000).toISOString() }
      );
    };

    if (active && tripId) start().catch(() => {});
    else stopCarpoolDriverTracking().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [active, tripId]);
}

const postPings = (pings, tripId) =>
  request({
    method: "POST",
    endpoint: "carpool/recordLocation",
    params: { pings, tripId },
  }).then((result) => {
    if (!result?.success) throw new Error("recordLocation rejected the batch");
  });

TaskManager.defineTask(TASK_CARPOOL_DRIVER_LOCATION, async ({ data, error }) => {
  if (error) return;
  // No trip, or past its end time: stop instead of keeping the GPS on.
  const context = await liveContextOrStop(TASK_CARPOOL_DRIVER_LOCATION);
  if (!context) return;

  const { locations } = data || {};
  for (const fix of locations || []) {
    if (!fix?.coords || fix.coords.accuracy > 150) continue;
    await bufferPing(BUFFER_KEY, {
      lat: fix.coords.latitude,
      lng: fix.coords.longitude,
      accuracy: fix.coords.accuracy ?? null,
      heading: fix.coords.heading ?? null,
      speed: fix.coords.speed ?? null,
      recordedAt: fix.timestamp,
    });
  }

  // Woken in the background with no app session: keep buffering, send later.
  if (request) await flushBuffer(BUFFER_KEY, (pings) => postPings(pings, context.tripId)).catch(() => {});
});
