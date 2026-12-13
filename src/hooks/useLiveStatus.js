import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { NavigationContext } from "@react-navigation/native";
import * as Notifications from "expo-notifications";

// For screens where someone waits for a decision taken elsewhere (the team
// approving access, an account, a car, a document). `check` re-reads the status.
// It runs:
// - when the screen opens or comes back into view;
// - when the app returns to the foreground (e.g. after tapping the notification);
// - as soon as any notification arrives while the screen is visible;
// - every `every` ms while the screen is visible and the app is open, if `poll`.
// Nothing runs in the background. `refresh` is for pull-to-refresh; `checkedAt`
// feeds the "Vérifié à l'instant" line. Works outside a navigator too.
export default function useLiveStatus(check, { poll = true, every = 30000, enabled = true } = {}) {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(navigation ? navigation.isFocused() : true);
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  const [refreshing, setRefreshing] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);
  const checkRef = useRef(check);
  checkRef.current = check;
  const runningRef = useRef(null);

  // Overlapping triggers (a push and the timer at once) share one request.
  const run = useCallback(() => {
    if (!runningRef.current) {
      runningRef.current = Promise.resolve()
        .then(() => checkRef.current())
        .then(() => setCheckedAt(new Date()))
        .catch(() => {})
        .finally(() => {
          runningRef.current = null;
        });
    }
    return runningRef.current;
  }, []);

  useEffect(() => {
    if (!navigation) return;
    const offFocus = navigation.addListener("focus", () => setFocused(true));
    const offBlur = navigation.addListener("blur", () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setAppActive(state === "active"));
    return () => sub.remove();
  }, []);

  const live = enabled && focused && appActive;

  useEffect(() => {
    if (live) run();
  }, [live, run]);

  useEffect(() => {
    if (!live || !poll) return;
    const timer = setInterval(run, every);
    return () => clearInterval(timer);
  }, [live, poll, every, run]);

  useEffect(() => {
    if (!live) return;
    const sub = Notifications.addNotificationReceivedListener(() => run());
    return () => sub.remove();
  }, [live, run]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  return { refreshing, refresh, checkedAt, check: run };
}
