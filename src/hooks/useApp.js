import React, { useEffect } from "react";
import { Linking, Platform, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useStore } from "_store";
import { useApi } from "_api";
import { t } from "_utils/lang";

const SETTINGS_RETRY_MS = 60 * 1000;
let settingsRetry = null;

export default function useApp() {
  const getRequest = useApi();

  const {
    main: { app, appLoaded, settings, cabTypes },
    actions: {
      setApp,
      removeApp,
      setSettings,
      setAuthCabTypes,
      setAppLaunched,
    },
  } = useStore();

  useEffect(() => {
    if (!appLoaded) {
      getSettings();
      getCabTypes();
    }
  }, []);

  // Settings gate the whole app (the root renders nothing without them). When
  // the backend can't be reached or is in maintenance, the app falls back to the
  // last settings it saved and shows the maintenance screen, then tries again
  // every minute. Before, a failure left the screen blank.
  const getSettings = async () => {
    clearTimeout(settingsRetry);
    let failure = null;
    const result = await getRequest({
      method: "GET",
      endpoint: "app/getsettings",
    }).catch((err) => {
      failure = err || new Error("settings");
      console.log(err);
    });

    if (!failure && result && !result.error) {
      AsyncStorage.setItem("@mamdoo-settings", JSON.stringify(result));
      setSettings(result);
      return result;
    }

    const saved = await AsyncStorage.getItem("@mamdoo-settings")
      .then((raw) => (raw ? JSON.parse(raw) : null))
      .catch(() => null);
    const message =
      failure?.code === "errors.maintenance" ? t("errors.maintenance") : t("errors.serverUnreachable");
    setSettings({ ...(saved || {}), maintenanceMode: { active: true, message } });
    settingsRetry = setTimeout(getSettings, SETTINGS_RETRY_MS);
    return null;
  };

  const getCabTypes = async () => {
    console.log("Getting Cab Types ...");
    const result = await getRequest({
      method: "GET",
      endpoint: "app/getcabtypes",
    }).catch((err) => {
      console.log(err);
    });

    setAuthCabTypes(result);

    return result;
  };

  const isWorkingHours = () => {
    if (settings.workingHours) {
      const currentDate = new Date();
      const currentHour = currentDate.getHours();

      // set working hours
      const startHour = settings.workingHours.startHour;
      const endHour = settings.workingHours.endHour;

      return currentHour >= startHour && currentHour < endHour;
    }

    return false;
  };

  const call = () => {
    const { phone: primaryPhoneNumber = "", secondPhoneNumber = "" } = settings;

    const phone = isWorkingHours() ? primaryPhoneNumber : secondPhoneNumber;

    if (!phone) {
      Alert.alert(t("errors.phoneNumber"));
      return;
    }

    var platformText = "";
    if (Platform.OS === "ios") platformText = `tel://${phone}`;
    // TODO why `tel` works and `telprompt` dont
    else platformText = `tel://${phone}`;

    Linking.canOpenURL(platformText)
      .then((supported) => {
        if (!supported) {
          Alert.alert(t("errors.unsuportedPhoneNumber"));
        } else {
          return Linking.openURL(platformText);
        }
      })
      .catch((err) => console.log(err));
  };

  return {
    app,
    settings,
    cabTypes,
    appLoaded,
    actions: {
      setApp,
      removeApp,
      call,
      getSettings,
      setAppLaunched,
      isWorkingHours,
    },
  };
}
