import { Platform } from "react-native";
import * as Application from "expo-application";

// An identifier for this install, sent as x-device-id. The server uses it only
// to notice a referral code entered on the referrer's own phone.
let cached = null;

const load = async () => {
  try {
    cached = Platform.OS === "android" ? Application.getAndroidId() : await Application.getIosIdForVendorAsync();
  } catch {
    cached = null;
  }
  return cached;
};

load();

export const deviceId = () => cached;
