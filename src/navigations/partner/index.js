import React, { useEffect } from "react";
import * as Location from "expo-location";
import HomeStack from "./stacks/Home";
import AuthStack from "./stacks/Auth";
import PendingStack from "./stacks/Pending";
import UploadStack from "./stacks/Upload";
import { useTheme } from "@react-navigation/native";
import { usePartner, useNotifications } from "_hooks";
import { useLocation } from "_hooks/partner";
import { LoadingV2 } from "_atoms";
import { useApp } from "_hooks";
import MaintenanceMode from "_organisms/MaintenanceMode";
import LocationDenied from "_components/organisms/LocationDenied";

export default function MainTabs({ role }) {
  const { colors } = useTheme();
  const partner = usePartner();
  const { grantStatus, isLoading, grantBackgroundStatus } = useLocation(
    partner.partner
  );
  const app = useApp();
  useNotifications();

  useEffect(() => {
    if (!partner.partnerLoaded) return;
    if (!partner.partner?.accessToken) {
      partner.actions.setPartnerRefreshed();
      return;
    }
    partner.actions.refresh();
  }, [partner.partnerLoaded]);

  if (!partner.partnerRefreshed || isLoading) return <LoadingV2 />;

  // if user don't give location permission then don't allow access to app
  if (
    grantStatus === Location.PermissionStatus.DENIED ||
    (process.env.EXPO_PUBLIC_ENV_NAME === "production" &&
      grantBackgroundStatus === Location.PermissionStatus.DENIED)
  )
    return <LocationDenied />;

  // A session is only stored once signed in (PIN or SMS code). An unverified one
  // can only be left from the old sign-up: back to the number step.
  return partner.partner?.accessToken && partner.partner?.verified ? (
    (
      partner.partner.status !== "new" ? (
        (app?.settings?.prelaunchMode?.active ||
          app?.settings?.driverAppDisabled?.active) &&
        !partner.partner.isAdmin ? (
          <MaintenanceMode
            message={
              app?.settings?.prelaunchMode?.active
                ? app.settings.prelaunchMode.message
                : app?.settings?.driverAppDisabled.message
            }
            onReload={app.actions?.getSettings}
            onLogout={partner.actions.logout}
          />
        ) : partner.partner.status === "pending" ||
          partner.partner.status === "suspended" ? (
          <PendingStack />
        ) : (
          <HomeStack role={role} />
        )
      ) : (
        <UploadStack />
      )
    )
  ) : (
    <AuthStack />
  );
}
