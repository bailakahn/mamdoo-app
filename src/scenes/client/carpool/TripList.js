import React, { useEffect, useMemo, useState } from "react";
import { View, ScrollView, ActivityIndicator, StyleSheet, TouchableOpacity } from "react-native";
import { Text, useTheme, Switch } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialIcons";
import { StepHeader, Modal, ConductNote, ChoiceChips } from "_molecules";
import { Button } from "_atoms";
import { useCarpool, useUser } from "_hooks";
import { t, lang } from "_utils/lang";
import { formatGnf as formatPrice } from "_utils/carpoolPrice";
import { formatTime } from "_utils/carpoolTime";
import { shortName } from "_utils/personName";
import { Spacing, Typography } from "_styles";

const { space, layout } = Spacing;

// "Toyota RAV4 2024 · Blanche · Clim" — what a rider weighs against the price.
const carLine = (car) =>
  [
    [car?.make, car?.model, car?.year].filter(Boolean).join(" "),
    car?.color,
    car?.airConditioning ? t("carpool.airConditioning") : null,
  ]
    .filter(Boolean)
    .join(" · ");

// "4,6" in French, "4.6" in English.
const formatScore = (score) => (lang === "fr" ? String(score).replace(".", ",") : String(score));

const isoDate = (d) => d.toISOString().slice(0, 10);
const TODAY = isoDate(new Date());
// Trips are published a week ahead, so riders can plan any day in that window.
const BOOKABLE_DAYS = Array.from({ length: 7 }, (_, i) =>
  isoDate(new Date(Date.now() + i * 24 * 60 * 60 * 1000))
);

// Every fact a rider needs to choose is on the card — time, price, seats left,
// driver, women-only. The whole card is the tap target: one obvious action per
// trip, without a row of identical "Réserver" buttons competing on screen.
const TripCard = ({ trip, onBook, colors }) => (
  <TouchableOpacity
    activeOpacity={0.75}
    onPress={() => onBook(trip)}
    accessibilityRole="button"
    accessibilityLabel={t("carpool.tripA11y", {
      time: formatTime(trip.departureAt),
      price: formatPrice(trip.priceGnf),
      driver: shortName(trip.driver),
    })}
    testID={`trip-${trip.tripId}`}
    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
  >
    <View style={styles.cardTop}>
      <View style={styles.flex}>
        <Text style={[styles.time, { color: colors.text }]}>{formatTime(trip.departureAt)}</Text>
        <Text style={[styles.timeHint, { color: colors.textSecondary }]}>
          {trip.tripOrigin?.name
            ? t("carpool.departsFromStop", { stop: trip.tripOrigin.name })
            : t("carpool.departureTime")}
        </Text>
      </View>
      <Text style={[styles.price, { color: colors.primary }]}>{formatPrice(trip.priceGnf)}</Text>
    </View>

    {/* The earliest time the car can reach this rider's stop: "from", never "at",
        so a car that comes early never makes the app wrong. Same as departure
        when the rider boards at the first stop, so not repeated then. */}
    {!!trip.pickupFrom && trip.boardIndex > 0 && (
      <View style={styles.row}>
        <Icon name="place" size={18} color={colors.primary} />
        <Text style={[styles.rowText, styles.strong, { color: colors.text }]} numberOfLines={2}>
          {t("carpool.atYourStopFrom", { stop: trip.boardStop?.name, time: formatTime(trip.pickupFrom) })}
        </Text>
      </View>
    )}

    {/* The driver's whole trip, so the rider can judge whether it fits. */}
    {!!trip.tripOrigin?.name && !!trip.tripDestination?.name && (
      <View style={styles.row}>
        <Icon name="route" size={18} color={colors.placeholder} />
        <Text style={[styles.rowText, { color: colors.text }]} numberOfLines={2}>
          {t("carpool.driverTrip", { from: trip.tripOrigin.name, to: trip.tripDestination.name })}
        </Text>
      </View>
    )}

    {!!carLine(trip.car) && (
      <View style={styles.row}>
        <Icon name="directions-car" size={18} color={colors.placeholder} />
        <Text style={[styles.rowText, { color: colors.text }]} numberOfLines={2}>
          {carLine(trip.car)}
        </Text>
      </View>
    )}

    <View style={[styles.footerRow, { borderTopColor: colors.divider }]}>
      <Icon name="person" size={18} color={colors.placeholder} />
      <Text style={[styles.driverName, { color: colors.text }]} numberOfLines={1}>
        {shortName(trip.driver)}
      </Text>
      {trip.rating?.score != null ? (
        <View
          style={[styles.badge, { backgroundColor: colors.warningContainer }]}
          accessibilityLabel={t("carpool.ratingA11y", { score: formatScore(trip.rating.score), count: trip.rating.count })}
        >
          <Icon name="star" size={13} color={colors.ratingStar} />
          <Text style={[styles.badgeText, { color: colors.onWarningContainer }]}>
            {formatScore(trip.rating.score)} ({trip.rating.count})
          </Text>
        </View>
      ) : (
        <View style={[styles.badge, { backgroundColor: colors.overlap }]}>
          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{t("carpool.newDriver")}</Text>
        </View>
      )}
      {trip.womenOnly && (
        <View style={[styles.badge, { backgroundColor: colors.womenOnlyContainer }]}>
          <Icon name="female" size={13} color={colors.onWomenOnlyContainer} />
          <Text style={[styles.badgeText, { color: colors.onWomenOnlyContainer }]}>
            {t("carpool.womenOnlyShort")}
          </Text>
        </View>
      )}
    </View>

    <View style={styles.seatsRow}>
      <Text style={[styles.seats, { color: colors.textSecondary }]}>
        {t("carpool.seatsLeftCount", { count: trip.seatsLeft })}
      </Text>
      <Text style={[styles.choose, { color: colors.primary }]}>{t("carpool.chooseTrip")}</Text>
      <Icon name="chevron-right" size={20} color={colors.primary} />
    </View>
  </TouchableOpacity>
);

export default function TripList({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const carpool = useCarpool();
  const user = useUser();

  const [confirming, setConfirming] = useState(null);
  const [booking, setBooking] = useState(false);
  const [credit, setCredit] = useState(0);
  const [useCredit, setUseCredit] = useState(true);
  // Drivers set their own prices, so a rider can put the cheapest first.
  const [sortBy, setSortBy] = useState("departure");
  const trips = useMemo(
    () =>
      sortBy === "price"
        ? [...carpool.trips].sort((a, b) => (a.priceGnf ?? Infinity) - (b.priceGnf ?? Infinity))
        : carpool.trips,
    [carpool.trips, sortBy]
  );
  const [savedUsual, setSavedUsual] = useState(false);
  const serviceDate = carpool.search.serviceDate || TODAY;
  // Women-only cars are only for women: nobody else is offered the filter.
  const isWoman = user.user?.gender === "female";

  const onSaveUsual = async () => {
    const route = await carpool.actions.saveUsualRoute();
    if (route) setSavedUsual(true);
  };

  useEffect(() => {
    carpool.actions.searchTrips();
  }, [carpool.search.womenOnly, carpool.search.serviceDate]);

  useEffect(() => {
    carpool.actions.loadCredit().then(setCredit);
  }, []);

  // The dialog stays open with the button loading until the booking is through,
  // so the rider sees it working; a refusal is explained by the hook's alert.
  const onConfirm = async () => {
    if (booking) return;
    setBooking(true);
    const result = await carpool.actions.bookTrip(confirming, { useCredit: credit > 0 && useCredit });
    setBooking(false);
    setConfirming(null);
    if (result) navigation.navigate("CarpoolBooked", { bookingId: result._id });
  };

  const { boardStop, exitStop } = carpool.search;
  const searching = carpool.isLoading && !booking;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StepHeader
        step={4}
        totalSteps={4}
        title={t("carpool.tripsTitle")}
        subtitle={`${boardStop?.name} → ${exitStop?.name}`}
        onBack={() => navigation.goBack()}
        onClose={() => navigation.navigate("CarpoolHome")}
      />

      {/* A week of named days rather than a calendar. Today and tomorrow are
          spelled out; later days show the weekday and date, which is how people
          already talk about a commute. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Without this a horizontal ScrollView stretches to fill the screen
        // height, leaving a gap under the days.
        style={styles.dateScroll}
        contentContainerStyle={styles.dateRow}
      >
        {BOOKABLE_DAYS.map((value, index) => {
          const active = serviceDate === value;
          const dayOfWeek = new Date(`${value}T00:00:00Z`).getUTCDay();
          const label =
            index === 0
              ? t("carpool.today")
              : index === 1
              ? t("carpool.tomorrow")
              : `${t(`carpool.weekday_${dayOfWeek}`)} ${value.slice(8, 10)}`;
          return (
            <TouchableOpacity
              key={value}
              onPress={() => carpool.actions.setCarpoolSearch({ serviceDate: value })}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.dateChip,
                {
                  backgroundColor: active ? colors.primary : "transparent",
                  borderColor: active ? colors.primary : colors.inputBorder,
                },
              ]}
            >
              <Text style={[styles.dateChipText, { color: active ? colors.white : colors.text }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {(carpool.trips.length > 1 || isWoman) && (
        <View style={styles.filters}>
          {carpool.trips.length > 1 && (
            <View style={styles.flex}>
              <ChoiceChips
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { value: "departure", label: t("carpool.sortDeparture"), icon: "schedule" },
                  { value: "price", label: t("carpool.sortPrice"), icon: "payments" },
                ]}
              />
            </View>
          )}
          {isWoman && (
            <TouchableOpacity
              onPress={() => carpool.actions.setCarpoolSearch({ womenOnly: !carpool.search.womenOnly })}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!carpool.search.womenOnly }}
              style={[
                styles.womenChip,
                {
                  backgroundColor: carpool.search.womenOnly ? colors.womenOnlyContainer : "transparent",
                  borderColor: carpool.search.womenOnly ? colors.onWomenOnlyContainer : colors.inputBorder,
                },
              ]}
            >
              <Icon
                name={carpool.search.womenOnly ? "check-box" : "check-box-outline-blank"}
                size={18}
                color={carpool.search.womenOnly ? colors.onWomenOnlyContainer : colors.placeholder}
              />
              <Text
                style={[
                  styles.womenChipText,
                  { color: carpool.search.womenOnly ? colors.onWomenOnlyContainer : colors.text },
                ]}
              >
                {t("carpool.womenOnlyToggle")}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {searching ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.list,
            carpool.trips.length === 0 && styles.listEmpty,
            { paddingBottom: Math.max(insets.bottom + space.lg, 28) },
          ]}
        >
          {carpool.trips.length === 0 ? (
            <View style={styles.center}>
              <Icon name="search-off" size={48} color={colors.placeholder} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{t("carpool.noTripsTitle")}</Text>
              <Text style={[styles.empty, { color: colors.textSecondary }]}>{t("carpool.noTripsHint")}</Text>
              <Button mode="outlined" onPress={() => navigation.navigate("CarpoolStops")} style={styles.emptyButton}>
                {t("carpool.changeStops")}
              </Button>
            </View>
          ) : (
            trips.map((trip) => <TripCard key={trip.tripId} trip={trip} colors={colors} onBook={setConfirming} />)
          )}

          <TouchableOpacity
            onPress={onSaveUsual}
            disabled={savedUsual}
            accessibilityRole="button"
            style={styles.usualRow}
          >
            <Icon name={savedUsual ? "bookmark" : "bookmark-border"} size={18} color={colors.primary} />
            <Text style={[styles.usualText, { color: colors.primary }]}>
              {savedUsual ? t("carpool.usualRouteSaved") : t("carpool.saveUsualRoute")}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Booking is money changing hands in cash, so it always confirms first.
          The shared Modal supplies the title and the close/cancel button. */}
      <Modal
        visible={!!confirming}
        title={t("carpool.confirmBookingTitle")}
        onDismiss={() => !booking && setConfirming(null)}
        onClose={() => !booking && setConfirming(null)}
      >
        <View style={styles.modal}>
          <Text style={[styles.modalBody, { color: colors.text }]}>
            {t("carpool.confirmBookingBody", {
              board: boardStop?.name,
              exit: exitStop?.name,
              time: confirming ? formatTime(confirming.departureAt) : "",
              price: formatPrice(confirming?.priceGnf),
            })}
          </Text>
          {credit > 0 && confirming && (
            <View style={[styles.creditRow, { backgroundColor: colors.primary + "12" }]}>
              <View style={styles.flex}>
                <Text style={[styles.creditTitle, { color: colors.text }]}>
                  {t("carpool.useCredit", { amount: formatPrice(Math.min(credit, confirming.priceGnf)) })}
                </Text>
                <Text style={[styles.creditHint, { color: colors.textSecondary }]}>
                  {t("carpool.creditBalance", { amount: formatPrice(credit) })}
                </Text>
              </View>
              <Switch value={useCredit} onValueChange={setUseCredit} />
            </View>
          )}
          <Text style={[styles.modalCash, { color: colors.textSecondary }]}>
            {credit > 0 && useCredit && confirming
              ? credit >= confirming.priceGnf
                ? t("carpool.payNothingCash")
                : t("carpool.payDriverCashRest", { amount: formatPrice(confirming.priceGnf - credit) })
              : t("carpool.payDriverCash")}
          </Text>

          <ConductNote text={t("carpool.conductRider")} />

          <Button
            mode="contained"
            onPress={onConfirm}
            loading={booking}
            disabled={booking}
            style={styles.modalButton}
            contentStyle={styles.modalButtonContent}
            icon="check"
            testID="confirm-booking"
          >
            {t("carpool.confirmBooking")}
          </Button>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  dateScroll: { flexGrow: 0 },
  dateRow: { flexDirection: "row", gap: space.sm, paddingHorizontal: layout.screenPaddingFlow, paddingBottom: space.md },
  dateChip: {
    minWidth: 84,
    paddingHorizontal: space.md,
    height: layout.minTapTarget,
    borderRadius: layout.radius,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  dateChipText: { ...Typography.text.bodySmall, fontWeight: "600" },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: layout.screenPaddingFlow,
    paddingBottom: space.md,
  },
  womenChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    minHeight: layout.minTapTarget,
    paddingHorizontal: space.md,
    borderRadius: layout.radius,
    borderWidth: 1,
  },
  womenChipText: { ...Typography.text.secondary, fontWeight: "600" },
  list: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.xs },
  listEmpty: { flexGrow: 1 },
  card: {
    borderRadius: layout.radius,
    padding: layout.cardPadding,
    marginBottom: layout.itemGap,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: space.md },
  time: { fontSize: 26, fontWeight: "700" },
  timeHint: Typography.text.caption,
  price: { fontSize: 20, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.md },
  rowText: { ...Typography.text.bodySmall, flex: 1 },
  strong: { fontWeight: "600" },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  driverName: { ...Typography.text.bodySmall, fontWeight: "600", flexShrink: 1 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: { ...Typography.text.min, fontWeight: "600" },
  seatsRow: { flexDirection: "row", alignItems: "center", marginTop: space.md },
  seats: { ...Typography.text.secondary, flex: 1 },
  choose: { ...Typography.text.secondary, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xxxl, gap: space.md },
  emptyTitle: { ...Typography.text.sectionTitle, marginTop: space.sm, textAlign: "center" },
  empty: { ...Typography.text.bodySmall, textAlign: "center" },
  emptyButton: { borderRadius: layout.radius, marginTop: space.sm },
  usualRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    minHeight: layout.minTapTarget,
    marginTop: space.sm,
  },
  usualText: { ...Typography.text.secondary, fontWeight: "600" },
  modal: { padding: space.sm },
  modalBody: { ...Typography.text.body, lineHeight: 23 },
  modalCash: { ...Typography.text.bodySmall, marginTop: space.md, marginBottom: space.xl },
  modalButton: { borderRadius: layout.radius, marginBottom: space.xs },
  modalButtonContent: { height: 50 },
  creditRow: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: layout.radius, padding: space.md, marginTop: space.md },
  creditTitle: { ...Typography.text.bodySmall, fontWeight: "600" },
  creditHint: { ...Typography.text.caption, marginTop: 2 },
});
