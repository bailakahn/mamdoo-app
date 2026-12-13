import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { LiveStatusNote } from "_molecules";
import { footerButtonProps } from "_organisms";
import { useCarpool, useCarpoolAuth } from "_hooks/carpoolDriver";
import { useApp } from "_hooks";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import { confirmLogout } from "_utils/confirmLogout";
import { formatPhone } from "_utils/phone";

const { space, layout } = Spacing;
const DOT = 32;

// The driver space for someone not yet let into the pilot. Instead of a wall of
// text, it shows where they are on the way in: account created (with the name
// and number the team approves), on the waiting list, access opened. The one
// action that moves them forward is the footer's primary button; signing out
// sits under it, and switching app is in the header like on the other screens.
export default function CarpoolDriverWaitlist({ status, onStatus, refreshing = false, onRefresh, checkedAt }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const carpool = useCarpool();
  const carpoolAuth = useCarpoolAuth();
  const app = useApp();
  const [busy, setBusy] = useState(false);

  const me = carpoolAuth.carpoolDriver || {};
  const identity = [[me.firstName, me.lastName].filter(Boolean).join(" "), (me.phoneNumber ? formatPhone(me.phoneNumber) : "")]
    .filter(Boolean)
    .join(" · ");
  const onList = status === "waitlisted";
  const revoked = status === "revoked";

  const join = async () => {
    setBusy(true);
    const next = await carpool.actions.joinWaitlist();
    setBusy(false);
    if (next) onStatus?.(next);
  };

  const logout = () =>
    confirmLogout(t2, async () => {
      await carpoolAuth.actions.logout();
      app.actions.removeApp();
    });

  const steps = [
    { state: "done", title: t2("carpoolDriver.stepAccount"), hint: identity },
    revoked
      ? { state: "blocked", title: t2("carpoolDriver.stepRevoked"), hint: t2("carpoolDriver.stepRevokedHint") }
      : onList
        ? { state: "done", title: t2("carpoolDriver.stepOnList"), hint: t2("carpoolDriver.stepOnListHint") }
        : { state: "current", title: t2("carpoolDriver.stepJoin"), hint: t2("carpoolDriver.stepJoinHint") },
    {
      state: onList ? "current" : "todo",
      title: t2("carpoolDriver.stepAccess"),
      hint: onList ? t2("carpoolDriver.stepAccessWaiting") : t2("carpoolDriver.stepAccessHint"),
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + space.sm }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {t2("carpoolDriver.waitlistSpace")}
        </Text>
        <TouchableOpacity
          onPress={() => app.actions.removeApp()}
          accessibilityRole="button"
          hitSlop={8}
          style={[styles.switchApp, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Icon name="swap-horiz" size={18} color={colors.primary} />
          <Text style={[styles.switchAppText, { color: colors.text }]}>{t2("account.changeApp")}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={[styles.heroIcon, { backgroundColor: colors.primary + "18" }]}>
          <Icon name={revoked ? "block" : "groups"} size={36} color={revoked ? colors.error : colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{t2("carpoolDriver.waitlistTitle")}</Text>
        <Text style={[styles.intro, { color: colors.textSecondary }]}>
          {revoked ? t2("carpoolDriver.waitlistRevoked") : t2("carpoolDriver.waitlistIntro")}
        </Text>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.waitlistProgress")}</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {steps.map((step, index) => (
            <Step key={index} {...step} index={index} last={index === steps.length - 1} colors={colors} />
          ))}
        </View>
        {!revoked && (
          <LiveStatusNote
            checkedAt={checkedAt}
            style={styles.note}
            labels={{
              justNow: t2("liveStatus.justNow"),
              minutesAgo: (count) => t2("liveStatus.minutesAgo", { count }),
              pull: t2("liveStatus.pull"),
            }}
          />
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
        {!onList && !revoked && (
          <Button {...footerButtonProps} icon="bell-ring-outline" loading={busy} disabled={busy} onPress={join}>
            {t2("carpoolDriver.waitlistJoin")}
          </Button>
        )}
        <Button
          {...footerButtonProps}
          mode="outlined"
          icon="logout"
          textColor={colors.error}
          onPress={logout}
          style={[footerButtonProps.style, { borderColor: colors.error }]}
        >
          {t2("account.logout")}
        </Button>
      </View>
    </View>
  );
}

// One line of the progress card: a dot (tick, number, or warning) joined to the
// next by a line, the step's title, and a hint underneath.
function Step({ state, title, hint, index, last, colors }) {
  const dot = {
    done: { bg: colors.successContainer, fg: colors.onSuccessContainer, icon: "check" },
    current: { bg: colors.primary, fg: colors.white },
    todo: { bg: colors.overlap, fg: colors.textSecondary },
    blocked: { bg: colors.dangerContainer, fg: colors.onDangerContainer, icon: "priority-high" },
  }[state];
  const muted = state === "todo";

  return (
    <View style={styles.step}>
      <View style={styles.rail}>
        <View style={[styles.dot, { backgroundColor: dot.bg }]}>
          {dot.icon ? (
            <Icon name={dot.icon} size={18} color={dot.fg} />
          ) : (
            <Text style={[styles.dotText, { color: dot.fg }]}>{index + 1}</Text>
          )}
        </View>
        {!last && <View style={[styles.line, { backgroundColor: colors.divider }]} />}
      </View>
      <View style={[styles.stepText, !last && styles.stepGap]}>
        <Text style={[styles.stepTitle, { color: muted ? colors.textSecondary : colors.text }]}>{title}</Text>
        {!!hint && <Text style={[styles.stepHint, { color: colors.textSecondary }]}>{hint}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    paddingHorizontal: layout.screenPaddingFlow,
    paddingBottom: space.sm,
  },
  headerTitle: { ...Typography.text.sectionTitle, flexShrink: 1 },
  switchApp: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    minHeight: layout.minTapTarget - 8,
    paddingHorizontal: space.md,
    borderRadius: layout.radius,
    borderWidth: 1,
  },
  switchAppText: { ...Typography.text.secondary, fontWeight: "600" },
  body: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.lg, paddingBottom: space.xl },
  heroIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  title: { ...Typography.text.screenTitle, marginTop: space.lg },
  intro: { ...Typography.text.bodySmall, marginTop: space.sm },
  sectionLabel: {
    ...Typography.text.caption,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: layout.sectionGap + space.sm,
    marginBottom: space.sm,
  },
  card: {
    borderRadius: layout.radius,
    borderWidth: 1,
    padding: layout.cardPadding,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  step: { flexDirection: "row", gap: space.md },
  rail: { alignItems: "center", width: DOT },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: "center", justifyContent: "center" },
  dotText: { ...Typography.text.secondary, fontWeight: "700" },
  line: { width: 2, flex: 1, marginVertical: space.xs, borderRadius: 1 },
  stepText: { flex: 1, paddingTop: space.xs },
  stepGap: { paddingBottom: space.lg },
  stepTitle: { ...Typography.text.body, fontWeight: "600" },
  stepHint: { ...Typography.text.secondary, marginTop: 2 },
  note: { marginTop: space.md },
  footer: {
    gap: layout.itemGap,
    paddingHorizontal: layout.screenPaddingFlow,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
