import React, { useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialIcons";
import { useCarpool } from "_hooks/carpoolDriver";
import { useLiveStatus } from "_hooks";
import { LiveStatusNote } from "_molecules";
import { stopCarpoolDriverTracking } from "_hooks/carpoolDriver/useCarpoolLocationTracking";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import { formatGnf } from "_utils/carpoolPrice";
import { formatTime, dayLabel } from "_utils/carpoolTime";

const { space, layout } = Spacing;

// One row of the set-up checklist. Done steps are ticked and quiet; the next step
// is the only thing that looks tappable, so the driver is never choosing between
// several half-finished paths.
const Step = ({ done, active, label, hint, onPress, colors }) => (
  <TouchableOpacity
    disabled={done || !active}
    onPress={onPress}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityState={{ disabled: done || !active, checked: done }}
    style={[
      styles.step,
      {
        borderColor: active ? colors.primary : colors.border,
        backgroundColor: active ? colors.primary + "0D" : colors.surface,
      },
    ]}
  >
    <Icon
      name={done ? "check-circle" : active ? "radio-button-unchecked" : "lock-outline"}
      size={24}
      color={done ? colors.successStrong : active ? colors.primary : colors.placeholder}
    />
    <View style={styles.flex}>
      <Text style={[styles.stepLabel, { color: done ? colors.textSecondary : colors.text }]}>{label}</Text>
      {!!hint && active && <Text style={[styles.stepHint, { color: colors.textSecondary }]}>{hint}</Text>}
    </View>
    {active && <Icon name="chevron-right" size={22} color={colors.primary} />}
  </TouchableOpacity>
);

// A tappable card with a label, a main line and a hint.
const Card = ({ icon, label, value, hint, onPress, colors, tone }) => {
  const bg = tone === "warning" ? colors.warningContainer : colors.surface;
  const fg = tone === "warning" ? colors.onWarningContainer : colors.text;
  const sub = tone === "warning" ? colors.onWarningContainer : colors.textSecondary;
  return (
    <TouchableOpacity
      disabled={!onPress}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole={onPress ? "button" : undefined}
      style={[styles.card, { backgroundColor: bg, borderColor: tone ? "transparent" : colors.border }]}
    >
      <Icon name={icon} size={24} color={tone ? fg : colors.primary} />
      <View style={styles.flex}>
        {!!label && <Text style={[styles.cardLabel, { color: sub }]}>{label}</Text>}
        <Text style={[styles.cardValue, { color: fg }]}>{value}</Text>
        {!!hint && <Text style={[styles.cardHint, { color: sub }]}>{hint}</Text>}
      </View>
      {!!onPress && <Icon name="chevron-right" size={22} color={sub} />}
    </TouchableOpacity>
  );
};

export default function CarpoolDriverHome({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const carpool = useCarpool();
  const [nextTrip, setNextTrip] = useState(undefined);
  const [week, setWeek] = useState(null);

  const profile = carpool.profile;
  // Documents sent, team not decided yet: the one checklist step the driver
  // cannot do themselves.
  const waitingOnTeam = !!profile?.onboarding?.hasRequiredDocuments && !profile?.onboarding?.verified;

  // Re-read on opening, on return to the app and on any notification (the team
  // approving the car or account sends one); every 30 s while waiting on them.
  const live = useLiveStatus(
    () =>
      carpool.actions.loadProfile().then((result) => {
        // No trip running: make sure no carpool GPS task is left on.
        // (Only on a successful load: a failed one says nothing about the trip.)
        if (result?.success && result.activeTrip?.status !== "in_progress") stopCarpoolDriverTracking().catch(() => {});
        const o = result?.onboarding;
        if (!(o?.verified && o?.hasCar && o?.hasRequiredDocuments && o?.hasTemplate)) return;
        return Promise.all([
          carpool.actions.loadTrips("upcoming").then((trips) =>
            setNextTrip((trips || []).find((t) => t.status !== "cancelled_by_admin") || null)
          ),
          carpool.actions.getBalance().then((r) => setWeek(r?.earnings?.totals?.week || null)),
        ]);
      }),
    { poll: waitingOnTeam }
  );

  if (!profile && carpool.isLoading) {
    return (
      <View style={[styles.screen, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const onboarding = profile?.onboarding;
  const setupDone =
    onboarding?.verified && onboarding?.hasCar && onboarding?.hasRequiredDocuments && onboarding?.hasTemplate;
  const balance = profile?.balance;
  const owes = (balance?.balanceGnf || 0) > 0;
  const nextBooked = nextTrip ? (nextTrip.seatsOffered ?? 0) - (nextTrip.seatsLeft ?? 0) : 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.body, { paddingTop: insets.top + space.md, paddingBottom: space.xxl }]}
        refreshControl={<RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <Text style={[styles.title, { color: colors.text }]}>{t2("carpoolDriver.title")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t2("carpoolDriver.subtitle")}</Text>

        {/* A trip running right now outranks everything else on the screen. */}
        {profile?.activeTrip && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate("TripsTab", { screen: "CarpoolDayOf", params: { tripId: profile.activeTrip._id } })
            }
            accessibilityRole="button"
            style={[styles.liveCard, { backgroundColor: colors.primary }]}
          >
            <Icon name="directions-car" size={28} color={colors.white} />
            <View style={styles.flex}>
              <Text style={[styles.liveTitle, { color: colors.white }]}>
                {profile.activeTrip.status === "in_progress"
                  ? t2("carpoolDriver.tripRunning")
                  : t2("carpoolDriver.tripToday")}
              </Text>
              <Text style={[styles.liveHint, { color: colors.white }]}>
                {formatTime(profile.activeTrip.departureAt)} · {t2("carpoolDriver.openManifest")}
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color={colors.white} />
          </TouchableOpacity>
        )}

        {profile?.adminCancelledTrips?.length > 0 && (
          <Card
            colors={colors}
            tone="warning"
            icon="info"
            value={t2("carpoolDriver.adminCancelledTitle", { count: profile.adminCancelledTrips.length })}
            hint={`${profile.adminCancelledTrips
              .map((trip) => `${dayLabel(trip.departureAt, t2)} ${formatTime(trip.departureAt)}`)
              .join(" · ")}\n${t2("carpoolDriver.adminCancelledHint")}`}
          />
        )}

        {!setupDone ? (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.setupLabel")}</Text>
            <Step
              colors={colors}
              done={!!profile?.enrolled}
              active={!profile?.enrolled}
              label={t2("carpoolDriver.stepJoin")}
              hint={t2("carpoolDriver.stepJoinHint")}
              onPress={() => navigation.navigate("CarpoolEnroll")}
            />
            <Step
              colors={colors}
              done={!!onboarding?.hasCar}
              active={!!profile?.enrolled && !onboarding?.hasCar}
              label={t2("carpoolDriver.stepCar")}
              hint={t2("carpoolDriver.stepCarHint")}
              onPress={() => navigation.navigate("CarpoolCar")}
            />
            <Step
              colors={colors}
              done={!!onboarding?.hasRequiredDocuments}
              active={!!onboarding?.hasCar && !onboarding?.hasRequiredDocuments}
              label={t2("carpoolDriver.stepDocuments")}
              hint={t2(onboarding?.hasRejectedDocument ? "carpoolDriver.stepDocumentsRejected" : "carpoolDriver.stepDocumentsHint")}
              onPress={() =>
                navigation.navigate("Documents", {
                  carId: (profile?.cars?.find((c) => c.active) || profile?.cars?.[0])?._id,
                })
              }
            />
            <Step
              colors={colors}
              done={!!onboarding?.verified}
              active={false}
              label={onboarding?.verified ? t2("carpoolDriver.stepVerifiedDone") : t2("carpoolDriver.stepVerified")}
            />
            <Step
              colors={colors}
              done={!!onboarding?.hasTemplate}
              active={!!onboarding?.verified && !onboarding?.hasTemplate}
              label={t2("carpoolDriver.stepTemplate")}
              hint={t2("carpoolDriver.stepTemplateHint")}
              onPress={() => navigation.navigate("TripsTab", { screen: "CarpoolTemplateForm", params: {} })}
            />
            {waitingOnTeam && (
              <LiveStatusNote
                checkedAt={live.checkedAt}
                style={styles.note}
                labels={{
                  justNow: t2("liveStatus.justNow"),
                  minutesAgo: (count) => t2("liveStatus.minutesAgo", { count }),
                  pull: t2("liveStatus.pull"),
                }}
              />
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.nextTrip")}</Text>
            {nextTrip === undefined ? (
              <ActivityIndicator color={colors.primary} style={styles.inlineLoader} />
            ) : nextTrip ? (
              <Card
                colors={colors}
                icon="event"
                label={`${dayLabel(nextTrip.departureAt, t2)} · ${formatTime(nextTrip.departureAt)}`}
                value={`${nextTrip.stopSequence?.[0]?.name} → ${nextTrip.stopSequence?.[nextTrip.stopSequence.length - 1]?.name}`}
                hint={`${t2("carpoolDriver.tripBooked", { count: nextBooked })} · ${t2("carpoolDriver.tripSeatsFree", { count: nextTrip.seatsLeft ?? 0 })}`}
                onPress={() => navigation.navigate("TripsTab", { screen: "CarpoolDayOf", params: { tripId: nextTrip._id } })}
              />
            ) : (
              <Card
                colors={colors}
                icon="add-road"
                value={t2("carpoolDriver.noNextTrip")}
                hint={t2("carpoolDriver.publishTrip")}
                onPress={() => navigation.navigate("TripsTab", { screen: "CarpoolTemplates" })}
              />
            )}

            {/* Tomorrow's trips run unless the driver changes them: a calm reminder. */}
            {profile?.pendingConfirmations > 0 && (
              <Card
                colors={colors}
                icon="notifications-none"
                value={t2("carpoolDriver.confirmNeeded", { count: profile.pendingConfirmations })}
                hint={t2("carpoolDriver.confirmHint")}
                onPress={() => navigation.navigate("TripsTab", { screen: "CarpoolConfirm" })}
              />
            )}

            {week && (
              <Card
                colors={colors}
                icon="account-balance-wallet"
                label={t2("carpoolDriver.weekEarnings")}
                value={formatGnf(week.netGnf)}
                hint={`${t2("carpoolDriver.earnedTrips", { count: week.trips })} · ${t2("carpoolDriver.earnedRiders", { count: week.riders })}`}
                onPress={() => navigation.navigate("EarningsTab", { screen: "CarpoolEarnings" })}
              />
            )}
          </View>
        )}

        {(owes || balance?.publicationBlocked) && (
          <View
            style={[
              styles.balanceBox,
              {
                borderColor: balance.publicationBlocked ? colors.error : colors.border,
                backgroundColor: balance.publicationBlocked ? colors.dangerContainer : colors.surface,
              },
            ]}
          >
            <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.youOwe")}</Text>
            <Text
              style={[
                styles.balanceValue,
                { color: balance.publicationBlocked ? colors.onDangerContainer : colors.text },
              ]}
            >
              {formatGnf(balance.balanceGnf)}
            </Text>
            <Text
              style={[
                styles.cardHint,
                { color: balance.publicationBlocked ? colors.onDangerContainer : colors.textSecondary },
              ]}
            >
              {balance.publicationBlocked
                ? t2("carpoolDriver.blockedHint")
                : balance.remainingBeforeBlockGnf != null
                ? t2("carpoolDriver.remainingHint", { amount: formatGnf(balance.remainingBeforeBlockGnf) })
                : ""}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: space.sm },
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: layout.screenPaddingFlow },
  title: { fontSize: 26, fontWeight: "700" },
  subtitle: { ...Typography.text.bodySmall, marginTop: space.xs, marginBottom: layout.sectionGap },
  section: { marginBottom: layout.sectionGap },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  inlineLoader: { marginVertical: space.lg },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderRadius: layout.radius,
    padding: layout.cardPadding,
    marginBottom: space.sm,
    minHeight: 64,
  },
  stepLabel: { ...Typography.text.body, fontWeight: "600" },
  stepHint: { ...Typography.text.caption, marginTop: 3 },
  liveCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderRadius: layout.radius,
    padding: space.lg,
    marginBottom: layout.itemGap,
  },
  liveTitle: { ...Typography.text.sectionTitle, fontWeight: "700" },
  liveHint: { ...Typography.text.secondary, marginTop: 2, opacity: 0.9 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderRadius: layout.radius,
    padding: layout.cardPadding,
    marginBottom: layout.itemGap,
  },
  cardLabel: Typography.text.caption,
  cardValue: { ...Typography.text.body, fontWeight: "700", marginTop: 2 },
  cardHint: { ...Typography.text.caption, marginTop: 2 },
  balanceBox: { borderRadius: layout.radius, borderWidth: 1, padding: layout.cardPadding },
  balanceValue: { fontSize: 24, fontWeight: "700", marginVertical: 2 },
});
