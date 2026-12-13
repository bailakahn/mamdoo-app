import React, { useRef, useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { PilotWaitlist, ModeSwitch, LiveStatusNote } from "_molecules";
import { footerButtonProps, GoodNews } from "_organisms";
import { useCarpool, useLiveStatus } from "_hooks";
import { Spacing, Typography } from "_styles";
import { t } from "_utils/lang";
import { shortName } from "_utils/personName";
import { formatTime, dayLabel } from "_utils/carpoolTime";

const { space, layout } = Spacing;

// The covoiturage home. Deliberately one decision: if the rider has a seat booked
// it is the first thing they see, otherwise there is a single obvious way forward.
export default function CarpoolHome({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const carpool = useCarpool();

  const [loaded, setLoaded] = useState(false);
  const [usualRoute, setUsualRoute] = useState(null);
  const [access, setAccess] = useState(null);
  const [joining, setJoining] = useState(false);
  const [toRate, setToRate] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const accessRef = useRef(null);

  // Re-read on opening, on return to the app and on any notification; while the
  // rider waits for access, also every 30 s. Access opened while they wait is
  // announced before the carpool home.
  const load = async () => {
    const status = await carpool.actions.loadAccess();
    if (status === "approved" && accessRef.current && accessRef.current !== "approved") setCelebrate(true);
    accessRef.current = status;
    setAccess(status);
    if (status !== "approved") return setLoaded(true);
    await Promise.all([
      carpool.actions.loadBookings("upcoming"),
      carpool.actions.loadSavedRoute().then(setUsualRoute),
      carpool.actions.loadPendingRatings().then((list) => setToRate(list?.length || 0)),
    ]);
    setLoaded(true);
    carpool.actions.loadCorridors();
  };
  const live = useLiveStatus(load, { poll: access !== null && access !== "approved" });
  const refreshControl = (
    <RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />
  );

  const join = async () => {
    setJoining(true);
    const status = await carpool.actions.joinWaitlist();
    setJoining(false);
    if (status) setAccess(status);
  };

  const startSearch = () => {
    carpool.actions.resetCarpoolSearch();
    navigation.navigate("CarpoolCorridor");
  };

  // One tap from the home screen to the trip list for the saved commute.
  const bookUsual = () => {
    carpool.actions.resetCarpoolSearch();
    carpool.actions.applySavedRoute(usualRoute);
    navigation.navigate("CarpoolTrips");
  };

  const upcoming = carpool.bookings || [];
  const approved = access === "approved";

  if (celebrate) {
    return (
      <GoodNews
        title={t("carpool.accessOpenTitle")}
        body={t("carpool.accessOpenBody")}
        action={t("carpool.accessOpenAction")}
        onContinue={() => setCelebrate(false)}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Same switch as on the ride home, with this side selected: "Course" goes back
          to ride-hailing. Replaces a ✕ that did not say where it went. */}
      <View style={[styles.header, { paddingTop: insets.top + space.md }]}>
        <ModeSwitch active="covoiturage" onCourse={() => navigation.navigate("Home")} />
        <Text style={[styles.title, { color: colors.text }]}>{t("carpool.homeTitle")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t("carpool.homeSubtitle")}</Text>
      </View>

      {!loaded ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !approved ? (
        <ScrollView contentContainerStyle={styles.body} refreshControl={refreshControl}>
          <PilotWaitlist
            status={access}
            busy={joining}
            onJoin={join}
            labels={{
              title: t("carpool.waitlistTitle"),
              body: t("carpool.waitlistBody"),
              revoked: t("carpool.waitlistRevoked"),
              join: t("carpool.waitlistJoin"),
              onList: t("carpool.waitlistOnList"),
            }}
          />
          {access !== "revoked" && (
            <LiveStatusNote
              checkedAt={live.checkedAt}
              labels={{
                justNow: t("liveStatus.justNow"),
                minutesAgo: (count) => t("liveStatus.minutesAgo", { count }),
                pull: t("liveStatus.pull"),
              }}
            />
          )}
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={[styles.body, { paddingBottom: space.xxl }]} refreshControl={refreshControl}>
            {upcoming.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("carpool.yourSeats")}</Text>
                {upcoming.map((booking) => (
                  <TouchableOpacity
                    key={booking._id}
                    activeOpacity={0.75}
                    onPress={() => navigation.navigate("CarpoolBooked", { bookingId: booking._id })}
                    accessibilityRole="button"
                    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.cardTop}>
                      <Text style={[styles.cardTime, { color: colors.text }]}>
                        {formatTime(booking.trip?.departureAt)}
                      </Text>
                      <Text style={[styles.cardDay, { color: colors.textSecondary }]}>
                        {dayLabel(booking.trip?.departureAt, t)}
                      </Text>
                    </View>
                    <Text style={[styles.cardRoute, { color: colors.text }]} numberOfLines={2}>
                      {booking.trip?.stopSequence?.[booking.boardIndex]?.name} →{" "}
                      {booking.trip?.stopSequence?.[booking.exitIndex]?.name}
                    </Text>
                    {booking.status === "cancelled_admin" && (
                      <Text style={[styles.cardMeta, { color: colors.error }]}>{t("carpool.bookingCancelledAdmin")}</Text>
                    )}
                    <View style={styles.cardFooter}>
                      <Icon name="person" size={16} color={colors.placeholder} />
                      <Text style={[styles.cardMeta, styles.flex, { color: colors.textSecondary }]}>
                        {shortName(booking.trip?.driverId)}
                      </Text>
                      <Icon name="chevron-right" size={20} color={colors.placeholder} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {usualRoute && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("carpool.usualRoute")}</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={bookUsual}
                  accessibilityRole="button"
                  style={[styles.card, styles.usualCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Icon name="repeat" size={22} color={colors.primary} />
                  <View style={styles.flex}>
                    <Text style={[styles.cardRoute, styles.noTop, { color: colors.text }]} numberOfLines={2}>
                      {usualRoute.boardStopId?.name} → {usualRoute.exitStopId?.name}
                    </Text>
                    <Text style={[styles.cardMeta, { color: colors.primary }]}>{t("carpool.usualRouteBook")}</Text>
                  </View>
                  <Icon name="chevron-right" size={20} color={colors.placeholder} />
                </TouchableOpacity>
              </View>
            )}

            {toRate > 0 && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate("CarpoolRate")}
                accessibilityRole="button"
                style={[styles.notice, { backgroundColor: colors.warningContainer }]}
              >
                <Icon name="star-border" size={22} color={colors.onWarningContainer} />
                <Text style={[styles.noticeText, { color: colors.onWarningContainer }]}>
                  {t("carpool.rateCount", { count: toRate })}
                </Text>
                <Icon name="chevron-right" size={20} color={colors.onWarningContainer} />
              </TouchableOpacity>
            )}

            <View style={[styles.hero, { backgroundColor: colors.primary + "12" }]}>
              <Icon name="groups" size={36} color={colors.primary} />
              <Text style={[styles.heroTitle, { color: colors.text }]}>
                {upcoming.length ? t("carpool.bookAnother") : t("carpool.ctaTitle")}
              </Text>
              <Text style={[styles.heroBody, { color: colors.textSecondary }]}>{t("carpool.ctaBody")}</Text>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate("CarpoolOnboarding", { replay: true })}
              accessibilityRole="button"
              style={styles.infoRow}
            >
              <Icon name="help-outline" size={20} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.primary }]}>{t("carpool.howItWorks")}</Text>
            </TouchableOpacity>
            <View style={styles.infoRow}>
              <Icon name="payments" size={20} color={colors.placeholder} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>{t("carpool.cashOnly")}</Text>
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              { borderTopColor: colors.divider, paddingBottom: Math.max(insets.bottom + layout.footerGapKeyboardClosed, layout.footerMinBottom) },
            ]}
          >
            <Button {...footerButtonProps} icon="magnify" onPress={startSearch} testID="carpool-find-seat">
              {t("carpool.findASeat")}
            </Button>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    paddingHorizontal: layout.screenPaddingFlow,
    paddingBottom: space.lg,
  },
  title: { fontSize: 26, fontWeight: "700", marginTop: space.lg },
  subtitle: { ...Typography.text.bodySmall, marginTop: space.xs },
  body: { paddingHorizontal: layout.screenPaddingFlow },
  section: { marginBottom: layout.sectionGap },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  card: {
    borderRadius: layout.radius,
    padding: layout.cardPadding,
    borderWidth: 1,
    marginBottom: layout.itemGap,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "baseline", gap: space.md },
  cardTime: { fontSize: 22, fontWeight: "700" },
  cardDay: Typography.text.secondary,
  cardRoute: { ...Typography.text.bodySmall, marginTop: space.sm },
  noTop: { marginTop: 0 },
  cardMeta: { ...Typography.text.secondary, marginTop: 2 },
  cardFooter: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.md },
  usualCard: { flexDirection: "row", alignItems: "center", gap: space.md },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderRadius: layout.radius,
    padding: space.md,
    marginBottom: layout.sectionGap,
    minHeight: layout.minTapTarget,
  },
  noticeText: { ...Typography.text.secondary, fontWeight: "600", flex: 1 },
  hero: { alignItems: "center", borderRadius: layout.radius, padding: space.xl },
  heroTitle: { ...Typography.text.sectionTitle, fontSize: 19, marginTop: space.md, textAlign: "center" },
  heroBody: { ...Typography.text.bodySmall, textAlign: "center", marginTop: space.sm },
  infoRow: { flexDirection: "row", alignItems: "center", gap: space.md, marginTop: space.lg, minHeight: layout.minTapTarget },
  infoText: { ...Typography.text.secondary, flex: 1 },
  footer: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
