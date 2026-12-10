import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Updates from "expo-updates";
import { useStore } from "_store";
import { useApi } from "_api";
import { FOREGROUND_CHECK_INTERVAL_MS } from "_utils/appUpdate";
import {
  LAUNCH_CHECK_TIMEOUT_MS,
  LAUNCH_FETCH_TIMEOUT_MS,
  isCriticalUpdate,
  otaEnabled,
  withTimeout,
} from "_utils/otaUpdate";

// Over-the-air updates. A normal update downloads in the background and applies
// at the next launch (expo-updates does that on its own). A critical one:
// - at launch, behind the splash screen: installed and reloaded before anything
//   shows, if found within 3 s (no network: the app opens as usual);
// - on return to the app (at most every 15 minutes): downloaded, then reloaded
//   only when no ride or trip is in progress. Otherwise it waits for the next
//   return to the app.
// launchChecked holds the splash screen until the launch check is over.
export default function useOtaUpdate() {
  const getRequest = useApi();
  const {
    main: { app },
    auth: { user, partner, carpoolDriver },
  } = useStore();
  const signedIn = !!{ client: user, partner, carpool: carpoolDriver }[app]?.accessToken;

  const [launchChecked, setLaunchChecked] = useState(!otaEnabled());
  const lastCheckAt = useRef(Date.now());
  const pending = useRef(false);
  const running = useRef(false);

  useEffect(() => {
    if (!otaEnabled()) return;
    (async () => {
      try {
        const check = await withTimeout(Updates.checkForUpdateAsync(), LAUNCH_CHECK_TIMEOUT_MS);
        if (!isCriticalUpdate(check)) return;
        const fetched = await withTimeout(Updates.fetchUpdateAsync(), LAUNCH_FETCH_TIMEOUT_MS);
        if (fetched?.isNew) await Updates.reloadAsync();
      } catch {
        // No network or no update server: open the app as usual.
      } finally {
        setLaunchChecked(true);
      }
    })();
  }, []);

  const safeToReload = useCallback(async () => {
    if (!signedIn) return true;
    const answer = await getRequest({ endpoint: "app/checkversion" }).catch(() => null);
    return !!answer && !answer.error && answer.rideInProgress === false;
  }, [signedIn, getRequest]);

  const onForeground = useCallback(async () => {
    if (running.current) return;
    if (!pending.current && Date.now() - lastCheckAt.current < FOREGROUND_CHECK_INTERVAL_MS) return;
    running.current = true;
    try {
      if (!pending.current) {
        lastCheckAt.current = Date.now();
        if (!isCriticalUpdate(await Updates.checkForUpdateAsync())) return;
        if (!(await Updates.fetchUpdateAsync()).isNew) return;
        pending.current = true;
      }
      if (await safeToReload()) await Updates.reloadAsync();
    } catch {
      // Tried again on the next return to the app.
    } finally {
      running.current = false;
    }
  }, [safeToReload]);

  useEffect(() => {
    if (!otaEnabled()) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") onForeground();
    });
    return () => sub.remove();
  }, [onForeground]);

  return { launchChecked };
}
