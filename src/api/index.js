import React, { useEffect, useState } from "react";
import { Platform, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import { useStore } from "_store";
import { t } from "_utils/lang"; // without this line it didn't work
import { deviceId } from "_utils/deviceId";
import { otaHeaders } from "_utils/otaUpdate";

const PROVIDER_URL = process.env.EXPO_PUBLIC_PROVIDER_URL;

var alertShown = false;
const UPDATE_REQUIRED_CODES = ["errors.updateRequired", "errors.incompatibleAppVersion"];
export function useApi() {
  const {
    main: { app },
    auth: { user = {}, partner = {}, carpoolDriver = {} },
    actions: { removeUser, removePartner, removeCarpoolDriver, setUpdateRequired, setMaintenance },
  } = useStore();

  // Keyed by surface rather than a client/not-client split, so a third (or
  // fourth) surface is a new entry here rather than a rewritten condition — the
  // binary version silently sent the ride driver's token for any non-client app
  // the day covoiturage stopped being a screen inside the ride driver app.
  const tokenBySurface = {
    client: user?.accessToken,
    partner: partner?.accessToken,
    carpool: carpoolDriver?.accessToken,
  };
  const removeSessionBySurface = {
    client: removeUser,
    partner: removePartner,
    carpool: removeCarpoolDriver,
  };

  const getRequest = ({ method = "GET", endpoint, params }) => {
    let url = PROVIDER_URL + endpoint;

    const options = {
      headers: {
        app,
        "x-mamdoo-access-token": tokenBySurface[app],
        "x-application-version": Application.nativeApplicationVersion,
        "x-build-version": Application.nativeBuildVersion,
        "x-os-type": Platform.OS,
        ...(deviceId() && { "x-device-id": deviceId() }),
        ...otaHeaders(),
      },
      method,
    };

    if (params)
      if (method === "POST") {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(params);
      } else {
        const queryString = Object.keys(params)
          .map((key) => key + "=" + params[key])
          .join("&");
        url += "?" + queryString;
      }

    // console.log("Making request", { url, options });
    return fetch(url, options)
      .then(async (res) => ({
        status: res.status,
        data: await res.json(),
      }))
      .then(({ status, data }) => {
        if (status !== 200) {
          // An old version keeps its session: the update screen takes over instead.
          if (status === 426 || UPDATE_REQUIRED_CODES.includes(data?.code)) {
            setUpdateRequired(true);
          } else if (data?.code === "errors.maintenance") {
            // Never a sign-out: the maintenance screen takes over and retries.
            setMaintenance(t("errors.maintenance"));
          } else if (
            ["errors.userBlocked", "errors.noUser"].includes(data.code) &&
            !alertShown
          ) {
            Alert.alert(
              t(data?.code ? `${data?.code}Title` : "errors.crashErrorTitle"),
              t(data?.code || "errors.crashErrorTitle"),
              [
                {
                  text: "OK",
                  onPress: () => {
                    alertShown = false;
                    removeSessionBySurface[app]?.();
                  },
                },
              ]
            );
            alertShown = true;
          }
          console.log({ status, data });
          const error = new Error(`${data.type}: ${data.message}`);
          error.code = data.code;
          error.status = status;
          throw error;
          return;
        }
        return data;
      })
      .catch((err) => {
        throw err;
      });
  };

  return getRequest;
}

export function api() {
  const getRequest = ({ method = "GET", endpoint, params }) => {
    AsyncStorage.getItem("@mamdoo-partner").then((user) => {
      const partner = JSON.parse(user);

      let url = PROVIDER_URL + endpoint;

      const options = {
        headers: {
          "x-mamdoo-access-token": partner?.accessToken,
        },
        method,
      };

      if (params)
        if (method === "POST") {
          options.headers["Content-Type"] = "application/json";
          options.body = JSON.stringify(params);
        } else {
          const queryString = Object.keys(params)
            .map((key) => key + "=" + params[key])
            .join("&");
          url += "?" + queryString;
        }

      // console.log("Making request", { url, options });
      return fetch(url, options)
        .then(async (res) => ({
          status: res.status,
          data: await res.json(),
        }))
        .then(({ status, data }) => {
          if (status !== 200) {
            const error = new Error(`${data.type}: ${data.message}`);
            error.code = data.code;
            error.status = status;
            throw error;
            return;
          }
          return data;
        })
        .catch((err) => {
          throw err;
        });
    });
  };

  return getRequest;
}
