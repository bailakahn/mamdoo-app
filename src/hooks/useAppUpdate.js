import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import { useStore } from "_store";
import { useApi } from "_api";
import {
  FOREGROUND_CHECK_INTERVAL_MS,
  SOFT_PROMPT_STORAGE_KEY,
  softPromptDue,
  startAppUpdate,
  updateStatus,
} from "_utils/appUpdate";

// The one place that decides whether this app version must or should be updated.
// Checked at launch, on return to the foreground (at most every 15 minutes) and
// whenever the backend answers "update required".
//
// Someone signed in is never blocked on the settings alone: the backend decides,
// because it lets a ride or trip in progress finish first. A failed check (no
// network) never blocks either; the backend refuses old versions on its own.
export default function useAppUpdate() {
  const getRequest = useApi();
  const {
    main: { app, settings, updateRequired },
    auth: { user, partner, carpoolDriver },
    actions: { setUpdateRequired, setSettings },
  } = useStore();

  const installed = Application.nativeApplicationVersion;
  const status = updateStatus(installed, settings);
  const signedIn = !!{ client: user, partner, carpool: carpoolDriver }[app]?.accessToken;

  const [softDue, setSoftDue] = useState(false);
  const [updating, setUpdating] = useState(false);
  const lastCheckAt = useRef(0);

  const askBackend = useCallback(
    (freshStatus) => {
      if (freshStatus !== "required" || !signedIn) return;
      getRequest({ endpoint: "app/checkversion" }).catch(() => {});
    },
    [signedIn, getRequest]
  );

  const check = useCallback(async () => {
    lastCheckAt.current = Date.now();
    const fresh = await getRequest({ endpoint: "app/getsettings" }).catch(() => null);
    if (fresh && !fresh.error) setSettings(fresh);
    const freshStatus = fresh && !fresh.error ? updateStatus(installed, fresh) : status;
    if (freshStatus !== "required") setUpdateRequired(false);
    askBackend(freshStatus);
  }, [getRequest, installed, status, askBackend, setUpdateRequired, setSettings]);

  useEffect(() => {
    lastCheckAt.current = Date.now();
    askBackend(status);
  }, [status, app, signedIn]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && Date.now() - lastCheckAt.current >= FOREGROUND_CHECK_INTERVAL_MS) check();
    });
    return () => sub.remove();
  }, [check]);

  useEffect(() => {
    if (status !== "recommended") return;
    AsyncStorage.getItem(SOFT_PROMPT_STORAGE_KEY)
      .then((last) => setSoftDue(softPromptDue(last)))
      .catch(() => setSoftDue(false));
  }, [status]);

  const dismissSoftPrompt = useCallback(() => {
    setSoftDue(false);
    AsyncStorage.setItem(SOFT_PROMPT_STORAGE_KEY, String(Date.now())).catch(() => {});
  }, []);

  const update = useCallback(async () => {
    dismissSoftPrompt();
    setUpdating(true);
    try {
      return await startAppUpdate();
    } finally {
      setUpdating(false);
    }
  }, [dismissSoftPrompt]);

  const blocking = updateRequired || (status === "required" && !signedIn);

  return {
    blocking,
    softPrompt: !blocking && status === "recommended" && softDue,
    installed,
    updating,
    actions: { update, dismissSoftPrompt, check },
  };
}
