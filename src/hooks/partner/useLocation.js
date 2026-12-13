import React, { useEffect, useState } from "react";
import { Alert } from "react-native";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { useApi } from "_api";
import { t2 } from "_utils/lang";
import { useStore } from "_store";
import { MOCK_LOCATION_ENABLED, MOCK_COORDS } from "./mockLocation";

import { TASKS, isRunning, startTask, stopTask } from "_utils/backgroundLocation";

const TASK_FETCH_LOCATION = TASKS.RIDE_DRIVER;
var request = null;
var partner = null;
export default function useLocation() {
  const getRequest = useApi();
  request = getRequest;
  const {
    auth: { partner: storePartner },
  } = useStore();

  partner = storePartner;

  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusForeground, requestForegroundPermission] =
    Location.useForegroundPermissions();
  const [statusBackground, requestBackgroundPermission] =
    Location.useBackgroundPermissions();

  useEffect(() => {
    if (MOCK_LOCATION_ENABLED) {
      setLocation(MOCK_COORDS);
      setIsLoading(false);
      return;
    }
    requestForegroundPermission();

    if (statusForeground?.status === Location.PermissionStatus.GRANTED)
      Location.getCurrentPositionAsync({}).then(
        ({ coords: { latitude, longitude } }) => {
          setLocation({ latitude, longitude });
        }
      );
    return () => {};
  }, []);

  useEffect(() => {
    if (statusForeground) {
      if (statusForeground.status === Location.PermissionStatus.GRANTED) {
        if (process.env.EXPO_PUBLIC_ENV_NAME === "production")
          requestBackgroundPermission();

        getCurrentPosition();
      } else if (statusForeground.status === Location.PermissionStatus.DENIED) {
        setIsLoading(false);
      }
    }
  }, [statusForeground]);

  // Background GPS only while the driver is online or on a ride, like Uber's
  // driver app: it stops the moment they go offline. Before, it started when the
  // app opened and was never stopped, so it ran offline, after logout and after
  // switching apps (registered tasks survive until explicitly stopped).
  const shouldTrack =
    statusBackground?.status === Location.PermissionStatus.GRANTED &&
    !!(storePartner?.isOnline || storePartner?.hasActiveRide);

  useEffect(() => {
    if (shouldTrack) {
      startTask(TASK_FETCH_LOCATION, {
        activityType: Location.ActivityType.AutomotiveNavigation,
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: 100,
        deferredUpdatesInterval: 15000,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: t2("locationService.rideTitle"),
          notificationBody: t2("locationService.rideBody"),
        },
      }).catch(() => {});
    } else {
      stopTask(TASK_FETCH_LOCATION).catch(() => {});
    }
  }, [shouldTrack]);

  useEffect(() => {
    if (
      statusForeground &&
      statusForeground.status !== Location.PermissionStatus.UNDETERMINED
    )
      setIsLoading(false);
  }, [statusBackground]);

  useEffect(() => {
    if (
      statusForeground &&
      statusForeground.status !== Location.PermissionStatus.UNDETERMINED
    )
      setIsLoading(false);
  }, [statusForeground]);

  const getCurrentPosition = async () => {
    if (MOCK_LOCATION_ENABLED) {
      setLocation(MOCK_COORDS);
      return MOCK_COORDS;
    }
    let {
      coords: { latitude, longitude },
    } = await Location.getCurrentPositionAsync({});
    setLocation({ latitude, longitude });

    return { latitude, longitude };
  };

  return {
    location,
    grantStatus: statusForeground?.status,
    grantBackgroundStatus: statusBackground?.status,
    error,
    isLoading,
    actions: { getCurrentPosition },
  };
}

TaskManager.defineTask(
  TASK_FETCH_LOCATION,
  async ({ data: { locations }, error }) => {
    if (error) {
      console.error(error);
      return;
    }
    // Woken with no driver online (offline, logged out, or a background relaunch
    // with no session loaded): stop the task instead of keeping the GPS on.
    if (!request || (!partner?.isOnline && !partner?.hasActiveRide)) {
      if (await isRunning(TASK_FETCH_LOCATION)) await stopTask(TASK_FETCH_LOCATION);
      return;
    }
    const [location] = locations;
    if (!location || location.coords.accuracy > 50) return;
    try {
      request({
        method: "POST",
        endpoint: "drivers/locationIdle",
        params: {
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          heading: location.coords.heading ?? null,
          accuracy: location.coords.accuracy,
          timestamp: location.timestamp,
        },
      });
    } catch (err) {
      console.error(err);
    }
  }
);
