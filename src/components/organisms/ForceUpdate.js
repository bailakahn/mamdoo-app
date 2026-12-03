import React, { useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { Button } from "_atoms";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import { footerButtonProps } from "./FormScreen";

const { space, layout } = Spacing;
const HERO = 88;
const ROW_ICON = 40;

// Shown when this app version can no longer be used. Never shown in the middle of
// a ride: the backend lets a ride in progress finish before refusing the version.
export default function ForceUpdate({ installed, updating = false, onUpdate }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  const store = t2(Platform.OS === "ios" ? "appUpdate.storeIos" : "appUpdate.storeAndroid");

  const update = async () => {
    setFailed(false);
    const result = await onUpdate?.();
    if (result === "failed") setFailed(true);
  };

  const rows = [
    { icon: "account-check-outline", title: t2("appUpdate.keepAccount"), hint: t2("appUpdate.keepAccountHint") },
    { icon: "lightning-bolt-outline", title: t2("appUpdate.quick"), hint: t2("appUpdate.quickHint", { store }) },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + space.xxxl * 2 }]}>
        <View style={[styles.hero, { backgroundColor: colors.primary + "18" }]}>
          <Icon name="cellphone-arrow-down" size={44} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{t2("appUpdate.requiredTitle")}</Text>
        <Text style={[styles.intro, { color: colors.textSecondary }]}>{t2("appUpdate.requiredBody")}</Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {rows.map((row, index) => (
            <View key={row.icon} style={[styles.row, index > 0 && { borderTopColor: colors.divider, ...styles.rowDivider }]}>
              <View style={[styles.rowIcon, { backgroundColor: colors.primary + "18" }]}>
                <Icon name={row.icon} size={22} color={colors.primary} />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>{row.title}</Text>
                <Text style={[styles.rowHint, { color: colors.textSecondary }]}>{row.hint}</Text>
              </View>
            </View>
          ))}
        </View>

        {!!installed && (
          <Text style={[styles.version, { color: colors.textSecondary }]}>
            {t2("appUpdate.installed", { version: installed })}
          </Text>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.divider,
            backgroundColor: colors.background,
            paddingBottom: Math.max(insets.bottom + layout.footerGapKeyboardClosed, layout.footerMinBottom),
          },
        ]}
      >
        {failed && (
          <Text style={[styles.error, { color: colors.error }]}>{t2("appUpdate.storeFailed", { store })}</Text>
        )}
        <Button {...footerButtonProps} icon="download" loading={updating} disabled={updating} onPress={update}>
          {t2("appUpdate.button")}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { paddingHorizontal: layout.screenPaddingFlow, paddingBottom: layout.sectionGap, alignItems: "center" },
  hero: {
    width: HERO,
    height: HERO,
    borderRadius: HERO / 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: layout.sectionGap,
  },
  title: { ...Typography.text.screenTitle, textAlign: "center" },
  intro: { ...Typography.text.body, textAlign: "center", marginTop: space.sm, marginBottom: layout.sectionGap },
  card: {
    alignSelf: "stretch",
    borderRadius: layout.radius,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: layout.cardPadding,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: layout.cardPadding },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth },
  rowIcon: {
    width: ROW_ICON,
    height: ROW_ICON,
    borderRadius: ROW_ICON / 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: layout.itemGap,
  },
  rowText: { flex: 1 },
  rowTitle: Typography.text.sectionTitle,
  rowHint: { ...Typography.text.secondary, marginTop: space.xs / 2 },
  version: { ...Typography.text.caption, marginTop: layout.sectionGap },
  error: { ...Typography.text.secondary, textAlign: "center", marginBottom: space.md },
  footer: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
