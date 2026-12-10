import * as Updates from "expo-updates";
import Constants from "expo-constants";

export const LAUNCH_CHECK_TIMEOUT_MS = 3000;
export const LAUNCH_FETCH_TIMEOUT_MS = 12000;

export const otaEnabled = () => !__DEV__ && Updates.isEnabled;

// Set by `yarn eas-update --critical` in the app config's "extra" section, which
// every update's manifest carries.
export const criticalIndexOf = (manifest) => {
  const value = manifest?.extra?.expoClient?.extra?.criticalIndex;
  return Number.isInteger(value) ? value : 0;
};

export const runningCriticalIndex = () => {
  const value = Constants.expoConfig?.extra?.criticalIndex;
  return Number.isInteger(value) ? value : 0;
};

export const isCriticalUpdate = (check, running = runningCriticalIndex()) =>
  !!check?.isAvailable && criticalIndexOf(check.manifest) > running;

// Resolves null when the work takes longer than ms (it keeps running behind).
export const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);

// Which code the app runs: "embedded" is the store build's own.
export const otaHeaders = () => {
  if (!Updates.isEnabled || !Updates.updateId) return {};
  if (Updates.isEmbeddedLaunch) return { "x-update-id": "embedded" };
  return {
    "x-update-id": Updates.updateId,
    ...(Updates.createdAt && { "x-update-created": Updates.createdAt.toISOString() }),
  };
};
