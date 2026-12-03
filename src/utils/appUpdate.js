import { Linking, Platform } from "react-native";
import compareVersions from "_utils/helpers/compareVersions";

export const FOREGROUND_CHECK_INTERVAL_MS = 15 * 60 * 1000;
export const SOFT_PROMPT_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const SOFT_PROMPT_STORAGE_KEY = "@mamdoo-update-prompted-at";

const APP_STORE_ID = "1608293063";
const ANDROID_PACKAGE = "com.mamdoo.app";
const STORE_LINKS = {
  ios: [`itms-apps://apps.apple.com/app/id${APP_STORE_ID}`, `https://apps.apple.com/app/id${APP_STORE_ID}`],
  android: [`market://details?id=${ANDROID_PACKAGE}`, `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`],
};

// Released apps (0.0.22) only know `minimumCompatibleVersion`; newer backends also
// send `appUpdate` with the recommended version for this phone's platform.
export function updateStatus(installed, settings = {}) {
  if (!installed) return "ok";
  const minimum = settings?.appUpdate?.minimum || settings?.minimumCompatibleVersion;
  const recommended = settings?.appUpdate?.recommended;
  if (minimum && compareVersions(installed, minimum) < 0) return "required";
  if (recommended && compareVersions(installed, recommended) < 0) return "recommended";
  return "ok";
}

export function softPromptDue(lastPromptedAt, now = Date.now()) {
  const last = Number(lastPromptedAt);
  return !last || now - last >= SOFT_PROMPT_INTERVAL_MS;
}

// Android: Google Play's own update screen, in the app. Only the "immediate" kind:
// the "flexible" kind restarts the app by itself once downloaded, which could
// happen in the middle of a ride. Required lazily so an older binary without the
// native module (reached by an OTA update) falls back to the store page.
async function startPlayUpdate() {
  try {
    const InAppUpdates = require("expo-in-app-updates");
    return (await InAppUpdates.startUpdate(true)) === true;
  } catch {
    return false;
  }
}

async function openStorePage(platform) {
  for (const url of STORE_LINKS[platform] || STORE_LINKS.android) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {}
  }
  return false;
}

export async function startAppUpdate(platform = Platform.OS) {
  if (platform === "android" && (await startPlayUpdate())) return "inApp";
  return (await openStorePage(platform)) ? "store" : "failed";
}
