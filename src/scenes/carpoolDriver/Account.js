import React, { useMemo, useCallback } from "react";
import { Alert, View, ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, List, Divider, Avatar, Switch } from "react-native-paper";
import { Classes } from "_styles";
import { t2 } from "_utils/lang";
import { confirmLogout } from "_utils/confirmLogout";
import { useApp, useTheme as useMamdooTheme } from "_hooks";
import { useCarpoolAuth, useCarpool } from "_hooks/carpoolDriver";
import { LoadingV2 } from "_atoms";

export default function CarpoolAccount({ navigation }) {
  const { colors } = useTheme();
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();
  const carpool = useCarpool();
  const theme = useMamdooTheme();

  const car = carpool.profile?.cars?.find((c) => c.active) || carpool.profile?.cars?.[0];
  const driver = carpoolAuth.carpoolDriver;
  // The profile has the current name (it may have just been edited); the stored
  // session is only the fallback while the profile loads.
  const me = carpool.profile?.me || driver || {};
  const gender = carpool.profile?.gender ?? null;

  // The profile holds the driver's gender; this tab can be opened before Home loaded it.
  useFocusEffect(
    useCallback(() => {
      if (!carpool.profile) carpool.actions.loadProfile();
    }, [])
  );

  const genderLabel =
    gender === "female"
      ? t2("profile.genderFemale")
      : gender === "male"
      ? t2("profile.genderMale")
      : gender === "undisclosed"
      ? t2("profile.genderUndisclosed")
      : t2("profile.genderNotSet");

  const chooseGender = () =>
    Alert.alert(t2("carpoolDriver.genderRow"), t2("carpoolDriver.genderHint"), [
      { text: t2("profile.genderFemale"), onPress: () => carpool.actions.setGender("female") },
      { text: t2("profile.genderMale"), onPress: () => carpool.actions.setGender("male") },
      { text: t2("profile.genderUndisclosed"), onPress: () => carpool.actions.setGender("undisclosed") },
    ]);

  const logout = () =>
    confirmLogout(t2, async () => {
      await carpoolAuth.actions.logout();
      app.actions.removeApp();
    });

  const menu = useMemo(
    () => [
      {
        title: t2("carpoolDriver.myCarsTitle"),
        icon: "car",
        onPress: () => navigation.navigate("CarpoolMyCars"),
      },
      {
        title: `${t2("carpoolDriver.genderRow")} : ${genderLabel}`,
        icon: "account-outline",
        onPress: chooseGender,
      },
      {
        title: t2("carpoolDriver.documentsTitle"),
        icon: "file-document-outline",
        onPress: () => navigation.navigate("Documents", { carId: car?._id }),
      },
      ...(!driver?.cab
        ? [
            {
              title: t2("carpoolDriver.addRideVehicle"),
              icon: "steering",
              onPress: () => navigation.navigate("AddRideVehicle"),
            },
          ]
        : []),
      {
        title: t2("carpoolDriver.howItWorks"),
        icon: "help-circle-outline",
        onPress: () => navigation.navigate("CarpoolOnboarding"),
      },
      {
        title: t2("emergencyContacts.title"),
        icon: "shield-account-outline",
        onPress: () => navigation.navigate("EmergencyContacts"),
      },
      {
        title: t2("referral.menu"),
        icon: "gift-outline",
        onPress: () => navigation.navigate("Referral"),
      },
      {
        title: t2("carpoolDriver.callMamdoo"),
        icon: "phone-outline",
        onPress: () => app.actions.call(),
      },
      {
        title: t2("account.changeApp"),
        icon: "compare-horizontal",
        onPress: () => app.actions.removeApp(),
      },
      {
        title: t2("account.logout"),
        icon: "exit-to-app",
        destructive: true,
        onPress: logout,
      },
    ],
    [car, driver?.cab, gender]
  );

  return carpoolAuth.isLoading ? (
    <LoadingV2 />
  ) : (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
    <ScrollView style={Classes.container2(colors)}>
      <View>
        <List.Item
          left={(props) => (
            <View style={{ paddingLeft: 10 }}>
              <Avatar.Text
                size={60}
                label={`${(me.firstName || "?").charAt(0).toUpperCase()}${(me.lastName || "").charAt(0).toUpperCase()}`}
              />
            </View>
          )}
          title={`${me.firstName || ""} ${me.lastName || ""}`}
          description={t2("carpoolDriver.myDetailsHint")}
          onPress={() => navigation.navigate("CarpoolEditProfile")}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          style={Classes.accountMenuItem(colors)}
          titleStyle={{ fontWeight: "bold", fontSize: 20 }}
        />
        <Divider />
      </View>

      <View>
        {menu.map(({ title, icon, onPress, destructive }, i) => (
          <View key={i}>
            <List.Item
              title={title}
              titleStyle={destructive ? { color: colors.error, fontWeight: "600" } : undefined}
              left={(props) => <List.Icon {...props} icon={icon} color={destructive ? colors.error : colors.primary} />}
              onPress={onPress}
              style={Classes.menuItem(colors)}
              right={(props) => <List.Icon {...props} icon={"chevron-right"} />}
            />
            <Divider />
          </View>
        ))}
      </View>

      <View>
        <List.Item
          title={t2("main.darkMode")}
          description={t2("main.enableDarkMode")}
          right={(props) => (
            <Switch
              color={colors.primary}
              value={theme.isDarkMode}
              onValueChange={() => theme.actions.setDarkMode(!theme.isDarkMode)}
            />
          )}
          style={Classes.accountMenuItem(colors)}
          titleStyle={{ fontWeight: "bold", fontSize: 20 }}
        />
        <Divider />
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}
