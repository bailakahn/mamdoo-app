import React, { useMemo } from "react";
import { View, ScrollView } from "react-native";
import {
  useTheme,
  List,
  Divider,
  Avatar,
  Switch,
  Snackbar,
} from "react-native-paper";
import { Classes } from "_styles";
import { t } from "_utils/lang";
import { confirmLogout } from "_utils/confirmLogout";
import { useApp, useUser, useTheme as useMamdooTheme } from "_hooks";
import { LoadingV2 } from "_atoms";

export default function AccountScene({ navigation, route }) {
  const { colors } = useTheme();
  const user = useUser();
  const app = useApp();
  const theme = useMamdooTheme();

  const { params: { showFeedbackSuccessMessage = false } = {} } = route;

  const hideFeedBackSuccessMessage = () => {
    navigation.setParams({ showFeedbackSuccessMessage: false });
  };
  const menu = useMemo(
    () => [
      {
        title: t("account.ridesHistory"),
        icon: "format-list-text",
        onPress: () => {
          navigation.navigate("RidesHistory");
        },
      },
      {
        title: t("account.feedback"),
        icon: "comment-text-multiple-outline",
        onPress: () => {
          navigation.navigate("Feedback");
        },
      },
      {
        title: t("emergencyContacts.title"),
        icon: "shield-account-outline",
        onPress: () => {
          navigation.navigate("EmergencyContacts");
        },
      },
      {
        title: t("wallet.menu"),
        icon: "wallet-outline",
        onPress: () => {
          navigation.navigate("Wallet");
        },
      },
      {
        title: t("referral.menu"),
        icon: "gift-outline",
        onPress: () => {
          navigation.navigate("Referral");
        },
      },
      {
        title: t("account.changeApp"),
        icon: "swap-horizontal",
        onPress: () => {
          app.actions.removeApp();
        },
      },
      {
        title: t("account.logout"),
        icon: "exit-to-app",
        destructive: true,
        onPress: () => confirmLogout(t, user.actions.logout),
      },
    ],
    []
  );

  return user.isLoading ? (
    <LoadingV2 />
  ) : (
    <>
      <ScrollView style={Classes.container2(colors)}>
        <View>
          <View>
            <List.Item
              left={(props) => (
                <View style={{ paddingLeft: 10 }}>
                  <Avatar.Text
                    size={60}
                    label={`${user.user.firstName
                      .charAt(0)
                      .toUpperCase()}${user.user.lastName
                      .charAt(0)
                      .toUpperCase()}`}
                  />
                </View>
              )}
              title={`${user.user.firstName} ${user.user.lastName}`}
              description={t("account.viewProfile")}
              onPress={() => navigation.navigate("Profile")}
              right={(props) => <List.Icon {...props} icon={"chevron-right"} />}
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
                  left={(props) => (
                    <List.Icon {...props} icon={icon} color={destructive ? colors.error : colors.primary} />
                  )}
                  onPress={onPress}
                  style={Classes.menuItem(colors)}
                  right={(props) => (
                    <List.Icon {...props} icon={"chevron-right"} />
                  )}
                />
                <Divider />
              </View>
            ))}
          </View>

          <View>
            <List.Item
              title={t("main.darkMode")}
              description={t("main.enableDarkMode")}
              right={(props) => (
                <Switch
                  color={colors.primary}
                  value={theme.isDarkMode}
                  onValueChange={() =>
                    theme.actions.setDarkMode(!theme.isDarkMode)
                  }
                />
              )}
              style={Classes.accountMenuItem(colors)}
              titleStyle={{ fontWeight: "bold", fontSize: 20 }}
            />
            <Divider />
          </View>
        </View>
      </ScrollView>
      <Snackbar
        visible={showFeedbackSuccessMessage}
        onDismiss={hideFeedBackSuccessMessage}
        action={{
          label: t("account.close"),
          onPress: () => {
            hideFeedBackSuccessMessage();
          },
          textColor: "#fff",
          labelStyle: { fontWeight: "bold" },
        }}
        style={{ backgroundColor: colors.primary }}
      >
        {t("account.feedbackConfirmation")}
      </Snackbar>
    </>
  );
}
