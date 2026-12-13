import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader } from "_molecules";
import { footerButtonProps } from "_organisms";
import { Spacing, Typography } from "_styles";
import { formatTime, dayLabel } from "_utils/carpoolTime";
import { useCarpool } from "_hooks/carpoolDriver";
import { useApp } from "_hooks";
import { t2 } from "_utils/lang";
import { formatGnf } from "_utils/carpoolPrice";
import { SIMULATOR_AVAILABLE } from "_hooks/carpoolDriver/useDriverPosition";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function CarpoolTemplates({ navigation }) {
  const app = useApp();
  const pricingEnabled = app.settings?.carpoolDriverPricingEnabled === true;
  const { colors } = useTheme();
  const carpool = useCarpool();
  const [loading, setLoading] = useState(true);
  const [upcoming, setUpcoming] = useState([]);

  useFocusEffect(
    useCallback(() => {
      Promise.all([carpool.actions.loadTemplates(), carpool.actions.loadTrips("upcoming")]).then(([, trips]) => {
        setUpcoming(trips || []);
        setLoading(false);
      });
    }, [])
  );

  const onTestTrip = async (template) => {
    const result = await carpool.actions.createTestTrip(template._id);
    if (!result?.trip) return;
    Alert.alert(
      t2("carpoolDriver.testTripCreatedTitle"),
      t2("carpoolDriver.testTripCreatedBody", { time: result.trip.departureTime }),
      [
        { text: t2("carpoolDriver.close"), style: "cancel" },
        {
          text: t2("carpoolDriver.testTripOpen"),
          onPress: () => navigation.navigate("CarpoolDayOf", { tripId: result.trip._id }),
        },
      ]
    );
  };

  const onDelete = (template) => {
    Alert.alert(t2("carpoolDriver.deleteTitle"), t2("carpoolDriver.deleteBody"), [
      { text: t2("carpoolDriver.wait"), style: "cancel" },
      {
        text: t2("carpoolDriver.deleteConfirm"),
        style: "destructive",
        onPress: () => carpool.actions.deleteTemplate(template._id),
      },
    ]);
  };

  // The driver's real dated trips come first: who booked, and when. Today's or
  // an imminent trip opens the trip-day screen.
  const upcomingTrips = upcoming.filter((trip) => trip.status !== "cancelled_by_admin");

  const TripRow = ({ trip }) => {
    const booked = (trip.seatsOffered ?? 0) - (trip.seatsLeft ?? 0);
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => navigation.navigate("CarpoolDayOf", { tripId: trip._id })}
        accessibilityRole="button"
        style={[styles.tripRow, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        <View style={styles.tripWhen}>
          <Text style={[styles.tripDay, { color: colors.textSecondary }]}>{dayLabel(trip.departureAt, t2)}</Text>
          <Text style={[styles.tripTime, { color: colors.text }]}>{formatTime(trip.departureAt)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={[styles.tripRoute, { color: colors.text }]} numberOfLines={2}>
            {trip.stopSequence?.[0]?.name} → {trip.stopSequence?.[trip.stopSequence.length - 1]?.name}
          </Text>
          <Text style={[styles.tripMeta, { color: booked > 0 ? colors.primary : colors.textSecondary }]}>
            {t2("carpoolDriver.tripBooked", { count: booked })} · {t2("carpoolDriver.tripSeatsFree", { count: trip.seatsLeft ?? 0 })}
          </Text>
        </View>
        <Icon name="chevron-right" size={22} color={colors.placeholder} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StepHeader title={t2("carpoolDriver.myTripsTitle")} />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: space.xxl }]}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {t2("carpoolDriver.upcomingTrips")}
          </Text>
          {upcomingTrips.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {carpool.templates.length ? t2("carpoolDriver.noUpcomingTrips") : t2("carpoolDriver.noUpcomingNoSchedule")}
            </Text>
          ) : (
            upcomingTrips.map((trip) => <TripRow key={trip._id} trip={trip} />)
          )}

          <Text style={[styles.sectionLabel, styles.sectionGap, { color: colors.textSecondary }]}>
            {t2("carpoolDriver.mySchedules")}
          </Text>
          {carpool.templates.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t2("carpoolDriver.noSchedulesHint")}</Text>
          )}
          {carpool.templates.map((template) => (
            <View key={template._id} style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <View style={styles.cardTop}>
                <Text style={[styles.time, { color: colors.text }]}>{template.departureTime}</Text>
                {!template.active && (
                  <View style={[styles.pausedBadge, { backgroundColor: colors.overlap }]}>
                    <Text style={[styles.pausedText, { color: colors.textSecondary }]}>{t2("carpoolDriver.paused")}</Text>
                  </View>
                )}
              </View>

              <Text style={[styles.corridor, { color: colors.textSecondary }]}>{template.corridorId?.name}</Text>

              <View style={styles.daysRow}>
                {DAY_ORDER.map((d) => {
                  const on = template.daysOfWeek?.includes(d);
                  return (
                    <View key={d} style={[styles.dayPill, { backgroundColor: on ? colors.primary : colors.overlap }]}>
                      <Text style={[styles.dayText, { color: on ? colors.white : colors.placeholder }]}>
                        {t2(`carpoolDriver.day_${d}`)}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.metaRow}>
                <Icon name="event-seat" size={16} color={colors.placeholder} />
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {t2("carpoolDriver.seatsOffered", { count: template.defaultSeatsOffered })}
                </Text>
                {pricingEnabled && (
                  <>
                    <Icon name="payments" size={16} color={colors.placeholder} />
                    <Text style={[styles.meta, { color: colors.textSecondary }]}>
                      {template.pricePerSeatGnf ? formatGnf(template.pricePerSeatGnf) : t2("carpoolDriver.priceIsRecommended")}
                    </Text>
                  </>
                )}
                {template.womenOnly && (
                  <>
                    <Icon name="female" size={16} color={colors.onWomenOnlyContainer} />
                    <Text style={[styles.meta, { color: colors.onWomenOnlyContainer }]}>{t2("carpoolDriver.womenOnlyShort")}</Text>
                  </>
                )}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => navigation.navigate("CarpoolTemplateForm", { template })}
                  accessibilityRole="button"
                  style={styles.action}
                >
                  <Text style={[styles.link, { color: colors.primary }]}>{t2("carpoolDriver.edit")}</Text>
                </TouchableOpacity>
                {/* Test builds only. */}
                {SIMULATOR_AVAILABLE && (
                  <TouchableOpacity onPress={() => onTestTrip(template)} accessibilityRole="button" style={styles.action}>
                    <Text style={[styles.link, { color: colors.primary }]}>{t2("carpoolDriver.testTrip")}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => onDelete(template)} accessibilityRole="button" style={styles.action}>
                  <Text style={[styles.link, { color: colors.error }]}>{t2("carpoolDriver.delete")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={[styles.footer, { borderTopColor: colors.divider, paddingBottom: space.lg }]}>
        <Button
          {...footerButtonProps}
          icon="plus"
          onPress={() => navigation.navigate("CarpoolTemplateForm", {})}
          testID="add-schedule"
        >
          {carpool.templates.length ? t2("carpoolDriver.addTrip") : t2("carpoolDriver.addFirstTrip")}
        </Button>
      </View>
    </View>
  );
}

const { space, layout } = Spacing;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: layout.screenPaddingFlow },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  sectionGap: { marginTop: layout.sectionGap },
  emptyText: { ...Typography.text.secondary, marginBottom: space.sm },
  tripRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderRadius: layout.radius,
    padding: space.md,
    marginBottom: space.sm,
    minHeight: 64,
  },
  tripWhen: { width: 72 },
  tripDay: Typography.text.caption,
  tripTime: { fontSize: 20, fontWeight: "700" },
  tripRoute: { ...Typography.text.secondary, fontWeight: "600" },
  tripMeta: { ...Typography.text.caption, marginTop: 2 },
  card: { borderWidth: 1, borderRadius: layout.radius, padding: layout.cardPadding, marginBottom: layout.itemGap },
  cardTop: { flexDirection: "row", alignItems: "center", gap: space.md },
  time: { fontSize: 24, fontWeight: "700" },
  pausedBadge: { paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: 8 },
  pausedText: { ...Typography.text.min, fontWeight: "600" },
  corridor: { ...Typography.text.secondary, marginTop: space.xs },
  daysRow: { flexDirection: "row", gap: 5, marginTop: space.md },
  dayPill: { width: 34, height: 30, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  dayText: { ...Typography.text.min, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: space.md },
  meta: { ...Typography.text.secondary, marginRight: space.sm },
  actions: { flexDirection: "row", gap: space.xl, marginTop: space.sm },
  action: { minHeight: layout.minTapTarget, justifyContent: "center" },
  link: { ...Typography.text.bodySmall, fontWeight: "600" },
  footer: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
