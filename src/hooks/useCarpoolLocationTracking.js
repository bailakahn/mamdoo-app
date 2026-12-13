import { useEffect } from "react";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { useApi } from "_api";
import { bufferPing, flushBuffer } from "_utils/carpoolLocationBuffer";
import { TASKS, startTask, stopTask, readContext, liveContextOrStop } from "_utils/backgroundLocation";
import { t } from "_utils/lang";

const TASK_CARPOOL_RIDER_LOCATION = TASKS.CARPOOL_RIDER;
const BUFFER_KEY = "@mamdoo-carpool-rider-location-buffer";

// The rider half of the trip trace (see hooks/carpoolDriver/useCarpoolLocationTracking).
// lib/carpool/adjudication.js compares rider and driver fixes (travelledTogether,
// wasPresentAtStop), so a disputed no-show can be settled automatically.
//
// It only needs to cover the moments that matter: waiting at the stop and the
// ride itself. So it runs from shortly before pickup until the trip ends, never
// days ahead (a trip is "confirmed" as soon as it is published), and it stops on
// its own once the stored end time passes, even after a restart.
const TRIP_MAX_HOURS = 4;

// `request` is read by the task, which is defined at module load and cannot
// close over hook state.
let request = null;

export const stopCarpoolRiderTracking = async () => {
  const context = await readContext(TASK_CARPOOL_RIDER_LOCATION);
  await stopTask(TASK_CARPOOL_RIDER_LOCATION);
  if (context?.tripId && request) {
    await flushBuffer(BUFFER_KEY, (pings) => postPings(pings, context)).catch(() => {});
  }
};

export default function useCarpoolLocationTracking({ active, tripId, bookingId, departureAt }) {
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
        TASK_CARPOOL_RIDER_LOCATION,
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 15000,
          distanceInterval: 20,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: t("locationService.carpoolTitle"),
            notificationBody: t("locationService.carpoolRiderBody"),
          },
        },
        {
          tripId: String(tripId),
          bookingId: bookingId ? String(bookingId) : null,
          until: new Date(Math.max(from, Date.now()) + TRIP_MAX_HOURS * 3600000).toISOString(),
        }
      );
    };

    if (active && tripId) start().catch(() => {});
    else stopCarpoolRiderTracking().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [active, tripId, bookingId]);
}

const postPings = (pings, context) =>
  request({
    method: "POST",
    endpoint: "carpool/recordLocation",
    params: { pings, tripId: context.tripId, bookingId: context.bookingId },
  }).then((result) => {
    if (!result?.success) throw new Error("recordLocation rejected the batch");
  });

// Same 150 m usable-accuracy threshold lib/carpool/adjudication.js applies.
TaskManager.defineTask(TASK_CARPOOL_RIDER_LOCATION, async ({ data, error }) => {
  if (error) return;
  // No trip, or past its end time: stop instead of keeping the GPS on.
  const context = await liveContextOrStop(TASK_CARPOOL_RIDER_LOCATION);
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
  if (request) await flushBuffer(BUFFER_KEY, (pings) => postPings(pings, context)).catch(() => {});
});
