import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Background location, started and stopped in one place.
//
// A background location task is registered with the OS: it survives the screen
// that started it, the app going to the background, and even a restart, until
// something explicitly stops it. So nothing here trusts an in-memory flag; it
// always asks the OS whether the task runs. Carpool tasks also store an end time
// with their trip, so a task woken in the background after a restart can see the
// trip is over and stop itself.

export const TASKS = {
  RIDE_DRIVER: "TASK_FETCH_LOCATION",
  CARPOOL_DRIVER: "TASK_CARPOOL_DRIVER_LOCATION",
  CARPOOL_RIDER: "TASK_CARPOOL_RIDER_LOCATION",
};

// The app each task belongs to (the value of the selected app in the store).
const OWNER_APP = {
  [TASKS.RIDE_DRIVER]: "partner",
  [TASKS.CARPOOL_DRIVER]: "carpool",
  [TASKS.CARPOOL_RIDER]: "client",
};

const contextKey = (task) => `@mamdoo-bg-location:${task}`;

export const isRunning = (task) => Location.hasStartedLocationUpdatesAsync(task).catch(() => false);

// Starts (or updates) a task. `context` is stored for carpool tasks:
// { tripId, bookingId?, until } with `until` an ISO date after which the task stops.
export const startTask = async (task, options, context = null) => {
  if (context) await AsyncStorage.setItem(contextKey(task), JSON.stringify(context)).catch(() => {});
  await Location.startLocationUpdatesAsync(task, options);
};

export const stopTask = async (task) => {
  await AsyncStorage.removeItem(contextKey(task)).catch(() => {});
  if (await isRunning(task)) await Location.stopLocationUpdatesAsync(task).catch(() => {});
};

export const readContext = async (task) => {
  const raw = await AsyncStorage.getItem(contextKey(task)).catch(() => null);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// For a carpool task: its trip context, or null (after stopping the task) when
// there is none or the trip's end time has passed.
export const liveContextOrStop = async (task) => {
  const context = await readContext(task);
  if (!context?.tripId || !context.until || Date.now() > new Date(context.until).getTime()) {
    await stopTask(task);
    return null;
  }
  return context;
};

// Run at launch, when the app comes back to the foreground and when the
// selected app changes: stops every task that does not belong to the app in use,
// and carpool tasks whose trip is over.
export const sweep = async (selectedApp) => {
  for (const task of Object.values(TASKS)) {
    if (!(await isRunning(task))) continue;
    if (OWNER_APP[task] !== selectedApp) {
      await stopTask(task);
      continue;
    }
    if (task !== TASKS.RIDE_DRIVER) await liveContextOrStop(task);
  }
};
