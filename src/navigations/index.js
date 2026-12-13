import React, { useEffect } from "react";
import { AppState, View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { NavigationContainer } from "@react-navigation/native";
import {
  Provider as PaperProvider,
  MD3LightTheme as DefaultTheme,
  MD3DarkTheme as DarkTheme,
} from "react-native-paper";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Ionicons from "@expo/vector-icons/Ionicons";
import Icon from "@expo/vector-icons/MaterialIcons";
import { useStore } from "_store";
import { useApp, useAppUpdate, useOtaUpdate, useTheme, useMonitoring } from "_hooks";
import { setScreen } from "_utils/crashLog";
import _ from "lodash";
import { Colors } from "_styles";
import ClientRoutes from "./client";
import PartnerRoutes from "./partner";
import CarpoolDriverRoutes from "./carpoolDriver";
import AppEntry from "../";
import { navigationRef } from "./RootNavigation";
import { sweep as sweepBackgroundLocation } from "_utils/backgroundLocation";
import { LoadingV2 } from "_atoms";
import LocationDisclosure from "_components/organisms/LocationDisclosure";
import MaintenanceMode from "_organisms/MaintenanceMode";
import ForceUpdate from "_organisms/ForceUpdate";
import UpdateBanner from "_organisms/UpdateBanner";

MaterialCommunityIcons.loadFont("home", { family: "material-community" });
MaterialCommunityIcons.loadFont("account-settings", {
  family: "material-community",
});
MaterialCommunityIcons.loadFont("arrow-left", {
  family: "material-community",
});
MaterialCommunityIcons.loadFont("google-maps", {
  family: "material-community",
});
MaterialCommunityIcons.loadFont("motorbike", {
  family: "material-community",
});
MaterialCommunityIcons.loadFont("map-marker-check", {
  family: "material-community",
});
MaterialCommunityIcons.loadFont("location-exit", {
  family: "material-community",
});

Ionicons.loadFont("information-circle-outline");

Icon.loadFont("clear");
Icon.loadFont("check");
Icon.loadFont("phone-forwarded");
Icon.loadFont("phone");
Icon.loadFont("info-outline");
export default function NavigationRoot({ mode }) {
  const mamdooTheme = useTheme();

  const { app, appLoaded, settings, actions } = useApp();
  const appUpdate = useAppUpdate();
  const ota = useOtaUpdate();
  useMonitoring();

  const {
    main: { backgroundPermission, backgroundPermissionReady },
    actions: {
      setBackgroundPermission,
      removeBackgroundPermission,
      bootstrapStore,
    },
  } = useStore();

  const themeMode = (mamdooTheme.isDarkMode && DarkTheme) || DefaultTheme;

  const theme = {
    ...themeMode,
    roundness: 2,
    colors: {
      ...themeMode.colors,
      ...Colors.colors[mamdooTheme.isDarkMode ? "dark" : "light"],
    },
  };

  useEffect(() => {
    bootstrapStore();
  }, []);

  // Stop background location that should not be running: tasks of an app not in
  // use (after switching apps or logging out) and carpool tasks whose trip is over.
  // At launch, on return to the foreground, and when the selected app changes.
  // Only once the selected app is known, or it would stop everything.
  useEffect(() => {
    if (!appLoaded) return;
    sweepBackgroundLocation(app).catch(() => {});
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") sweepBackgroundLocation(app).catch(() => {});
    });
    return () => sub.remove();
  }, [appLoaded, app]);

  // Hide the OS splash screen once all startup gates are satisfied.
  useEffect(() => {
    if (appLoaded && mamdooTheme.darkModeLoaded && backgroundPermissionReady && !_.isEmpty(settings) && ota.launchChecked) {
      SplashScreen.hideAsync();
    }
  }, [appLoaded, mamdooTheme.darkModeLoaded, backgroundPermissionReady, settings, ota.launchChecked]);

  // console.log({ backgroundPermission, app });
  // const [ready, setIsReady] = useState(false);

  // useEffect(() => {
  //     const bootStrapAsync = async () => {
  //         try {
  //             await SplashScreen.preventAutoHideAsync();
  //         } catch (e) {
  //             console.warn(e);
  //         }
  //         setTimeout(async () => {
  //             // AsyncStorage.removeItem("@mamdoo-selected-app");
  //             setIsReady(true);
  //             await SplashScreen.hideAsync();
  //         }, 3000);
  //     };

  //     bootStrapAsync();
  // }, [app]);

  if (
    !appLoaded ||
    !mamdooTheme.darkModeLoaded ||
    !backgroundPermissionReady ||
    _.isEmpty(settings)
  )
    return null;

  if (appUpdate.blocking)
    return (
      <PaperProvider theme={{ ...theme }}>
        <StatusBar style={mamdooTheme.isDarkMode ? "light" : "dark"} />
        <ForceUpdate
          installed={appUpdate.installed}
          updating={appUpdate.updating}
          onUpdate={appUpdate.actions.update}
        />
      </PaperProvider>
    );

  if (settings?.maintenanceMode?.active)
    return (
      <MaintenanceMode
        message={settings.maintenanceMode.message}
        onReload={actions?.getSettings}
      />
    );

  if (backgroundPermission == "notLoaded" && app == "partner")
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: "#fff",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ScrollView>
          <LocationDisclosure
            setBackgroundPermission={setBackgroundPermission}
          />
        </ScrollView>
      </SafeAreaView>
    );

  return (
    <PaperProvider theme={{ ...theme }}>
      <StatusBar style={mamdooTheme.isDarkMode ? "light" : "dark"} />
      <NavigationContainer
        ref={navigationRef}
        theme={theme}
        onReady={() => setScreen(navigationRef.current?.getCurrentRoute()?.name)}
        onStateChange={() => setScreen(navigationRef.current?.getCurrentRoute()?.name)}
      >
        {!app ? (
          <AppEntry />
        ) : app === "client" ? (
          <ClientRoutes />
        ) : app === "carpool" ? (
          <CarpoolDriverRoutes />
        ) : (
          <PartnerRoutes />
        )}
      </NavigationContainer>
      <UpdateBanner
        visible={appUpdate.softPrompt}
        updating={appUpdate.updating}
        onUpdate={appUpdate.actions.update}
        onLater={appUpdate.actions.dismissSoftPrompt}
      />
    </PaperProvider>
  );
}
