import React, { useState, useEffect, useRef, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Alert, BackHandler, View, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { Text, useTheme, Switch } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { ChoiceCard, StepHeader, StopPicker } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { useApp } from "_hooks";
import { useApi } from "_api";
import { t2 } from "_utils/lang";
import { formatGnf, stepPrice } from "_utils/carpoolPrice";
import { corridorColor } from "_utils/corridorColor";

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const SEAT_OPTIONS = [1, 2, 3, 4];

// 15-minute slots across the two commute windows, generated rather than hand-listed
// so a driver leaving at, say, 06:45 has an option — the old fixed 12-slot list
// (:00/:30 only) had no way to express that.
const timeSlots = (startHour, startMinute, endHour, endMinute, stepMinutes) => {
  const slots = [];
  let h = startHour;
  let m = startMinute;
  while (h < endHour || (h === endHour && m <= endMinute)) {
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    m += stepMinutes;
    if (m >= 60) {
      m -= 60;
      h += 1;
    }
  }
  return slots;
};

const HOURS = [
  ...timeSlots(5, 0, 9, 0, 15),
  ...timeSlots(15, 30, 19, 30, 15),
];

// Publishing a recurring trip, as a wizard rather than a form.
//
// The Kaloum tail is the part §11 singled out as least obvious. The spec has the
// driver pick 2-4 ordered stops from a shared list; instead this asks one question
// — "which road do you take through Kaloum?" — because §1 states there are exactly
// three, and a road maps to an ordered stop set on the server. An ordered
// multi-select becomes a three-way choice with no loss of expressiveness.
export default function CarpoolTemplateForm({ navigation, route }) {
  const { colors } = useTheme();
  const carpool = useCarpool();
  const getRequest = useApi();
  const app = useApp();
  // Older servers do not send the flag; they also do not accept a price.
  const pricingEnabled = app.settings?.carpoolDriverPricingEnabled === true;
  const totalSteps = pricingEnabled ? 6 : 5;

  const editing = route.params?.template || null;

  const [step, setStep] = useState(1);
  // Step 4 asks "where do you get on" then "where do you get off" as two
  // distinct questions, same as the rider booking flow — not one long list
  // where the second half only becomes visible after scrolling past the first.
  const [stopPhase, setStopPhase] = useState("board");
  const [data, setData] = useState({
    corridors: [],
    kaloumRoads: [],
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    corridorId: editing?.corridorId?._id || null,
    corridorCode: editing?.corridorId?.code || null,
    direction: editing?.direction || null,
    kaloumRoad: editing?.kaloumRoad || null,
    originStopId: editing?.originStopId || null,
    destinationStopId: editing?.destinationStopId || null,
    departureTime: editing?.departureTime || null,
    daysOfWeek: editing?.daysOfWeek || [1, 2, 3, 4, 5],
    defaultSeatsOffered: editing?.defaultSeatsOffered || null,
    womenOnly: editing?.womenOnly || false,
    pricePerSeatGnf: editing?.pricePerSeatGnf ?? null,
  });
  const [price, setPrice] = useState(null);
  const previewTimer = useRef(null);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    (async () => {
      const [corridorsResult] = await Promise.all([
        getRequest({ method: "GET", endpoint: "carpool/getCorridors" }).catch(() => null),
        carpool.actions.loadProfile(),
      ]);
      if (corridorsResult?.success) {
        setData({
          corridors: corridorsResult.corridors,
          kaloumRoads: corridorsResult.kaloumRoads,
        });
      }
      setLoading(false);
    })();
  }, []);

  const car = carpool.profile?.cars?.find((c) => c.active) || carpool.profile?.cars?.[0];
  const driverGender = carpool.profile?.gender ?? null;

  const onWomenOnlyChange = (on) => {
    if (!on || driverGender === "female") return set({ womenOnly: on });
    Alert.alert(t2("carpoolDriver.womenOnlyAskTitle"), t2("carpoolDriver.womenOnlyAskBody"), [
      {
        text: t2("carpoolDriver.womenOnlyAskNo"),
        style: "cancel",
      },
      {
        text: t2("carpoolDriver.womenOnlyAskYes"),
        onPress: async () => {
          const result = await carpool.actions.setGender("female");
          if (result?.success) set({ womenOnly: true });
        },
      },
    ]);
  };
  const corridor = data.corridors.find((c) => c._id === form.corridorId);

  // The full route in travel order, so origin and destination can be picked from
  // the same list the trip will actually run.
  const stopsInOrder = () => {
    if (!corridor) return [];
    const road = data.kaloumRoads.find((r) => r.id === form.kaloumRoad);
    const inbound = [...corridor.stops, ...(road?.stops || [])];
    return form.direction === "outbound" ? [...inbound].reverse() : inbound;
  };

  const routeForPrice = () => ({
    corridorId: form.corridorId,
    direction: form.direction,
    kaloumRoad: form.kaloumRoad,
    originStopId: form.originStopId,
    destinationStopId: form.destinationStopId,
  });

  // The server owns the recommendation and the ceiling; the field starts at the
  // recommended price and every change is checked again, debounced.
  const loadPrice = (pricePerSeatGnf) => {
    clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(async () => {
      const result = await carpool.actions.previewPrice({ ...routeForPrice(), pricePerSeatGnf });
      if (result?.success) setPrice(result);
    }, pricePerSeatGnf === undefined ? 0 : 350);
  };

  useEffect(() => {
    if (step === 6) loadPrice(form.pricePerSeatGnf ?? undefined);
    return () => clearTimeout(previewTimer.current);
  }, [step]);

  const shownPrice = form.pricePerSeatGnf ?? price?.recommendedGnf ?? null;

  const changePrice = (next) => {
    const value = next === price?.recommendedGnf ? null : next;
    set({ pricePerSeatGnf: value });
    setPrice((p) => (p ? { ...p, priceGnf: next, allowed: true, reason: undefined } : p));
    loadPrice(next);
  };

  const onSave = async () => {
    setBusy(true);
    const result = await carpool.actions.saveTemplate({
      ...(editing && { templateId: editing._id }),
      carId: car?._id,
      corridorId: form.corridorId,
      direction: form.direction,
      kaloumRoad: form.kaloumRoad,
      originStopId: form.originStopId,
      destinationStopId: form.destinationStopId,
      departureTime: form.departureTime,
      daysOfWeek: form.daysOfWeek,
      defaultSeatsOffered: form.defaultSeatsOffered,
      // Older women-only schedules of drivers who are not women save as normal trips.
      womenOnly: driverGender === "female" ? form.womenOnly : false,
      ...(pricingEnabled && { pricePerSeatGnf: form.pricePerSeatGnf }),
    });
    setBusy(false);
    if (result?.success) navigation.navigate("CarpoolTemplates");
  };

  const back = () => {
    if (step === 4 && stopPhase === "exit") {
      setStopPhase("board");
      set({ destinationStopId: null });
      return;
    }
    if (step > 1) {
      setStep(step - 1);
      return;
    }
    navigation.goBack();
  };

  // ✕ leaves the whole form. Asks first once the driver has made real progress,
  // since walking the steps again is work.
  const onClose = () => {
    if (step === 1 && !editing) return navigation.goBack();
    Alert.alert(t2("carpoolDriver.leaveTitle"), t2("carpoolDriver.leaveTripBody"), [
      { text: t2("carpoolDriver.leaveStay"), style: "cancel" },
      { text: t2("carpoolDriver.leaveConfirm"), style: "destructive", onPress: () => navigation.goBack() },
    ]);
  };

  // Android hardware back follows the on-screen back arrow, one step at a time.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        back();
        return true;
      });
      return () => sub.remove();
    }, [step, stopPhase])
  );

  if (loading) {
    return (
      <View style={[styles.screen, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const TITLES = {
    1: t2("carpoolDriver.formCorridorTitle"),
    2: t2("carpoolDriver.formDirectionTitle"),
    3: t2("carpoolDriver.formRoadTitle"),
    4: stopPhase === "board" ? t2("carpoolDriver.whereStart") : t2("carpoolDriver.whereEnd"),
    5: t2("carpoolDriver.formScheduleTitle"),
    6: t2("carpoolDriver.formPriceTitle"),
  };

  const stopsForPhase = () => {
    const all = stopsInOrder();
    if (stopPhase === "board") return all;
    const boardIndex = all.findIndex((s) => s._id === form.originStopId);
    return all.slice(boardIndex + 1);
  };

  const kaloumRoadLabel = form.kaloumRoad ? t2(`carpoolDriver.road_${form.kaloumRoad}`) : "";

  // The last two steps end with an action; it sits at the bottom like every form.
  const footer =
    step === 5 ? (
      <Button
        {...footerButtonProps}
        icon={pricingEnabled ? "arrow-right" : "check"}
        loading={busy}
        disabled={busy || !form.departureTime || !form.daysOfWeek.length || !form.defaultSeatsOffered}
        onPress={pricingEnabled ? () => setStep(6) : onSave}
      >
        {pricingEnabled
          ? t2("carpoolDriver.next")
          : editing
            ? t2("carpoolDriver.saveChanges")
            : t2("carpoolDriver.publishTrip")}
      </Button>
    ) : step === 6 ? (
      <Button
        {...footerButtonProps}
        icon="check"
        loading={busy}
        disabled={busy || !price || !price.allowed}
        onPress={onSave}
      >
        {editing ? t2("carpoolDriver.saveChanges") : t2("carpoolDriver.publishTrip")}
      </Button>
    ) : null;

  return (
    <FormScreen
      footer={footer}
      contentStyle={styles.formContent}
      header={
      <StepHeader
        step={step}
        totalSteps={totalSteps}
        title={TITLES[step]}
        subtitle={
          step === 3
            ? t2("carpoolDriver.formRoadHint")
            : step === 4 && stopPhase === "exit"
              ? t2("carpoolDriver.boardingAt", {
                  stop: stopsInOrder().find((s) => s._id === form.originStopId)?.name,
                })
              : undefined
        }
        onBack={back}
        onClose={onClose}
      />
      }
    >
        {step === 1 &&
          data.corridors.map((c) => (
            <ChoiceCard
              key={c._id}
              accentColor={corridorColor(c.code, colors)}
              title={c.name}
              selected={form.corridorId === c._id}
              onPress={() => {
                set({ corridorId: c._id, corridorCode: c.code, originStopId: null, destinationStopId: null });
                setStep(2);
              }}
            />
          ))}

        {step === 2 && (
          <>
            <ChoiceCard
              icon="arrow-forward"
              title={t2("carpoolDriver.directionInbound")}
              subtitle={t2("carpoolDriver.directionInboundHint")}
              selected={form.direction === "inbound"}
              onPress={() => {
                set({ direction: "inbound", originStopId: null, destinationStopId: null });
                setStep(3);
              }}
            />
            <ChoiceCard
              icon="arrow-back"
              title={t2("carpoolDriver.directionOutbound")}
              subtitle={t2("carpoolDriver.directionOutboundHint")}
              selected={form.direction === "outbound"}
              onPress={() => {
                set({ direction: "outbound", originStopId: null, destinationStopId: null });
                setStep(3);
              }}
            />
          </>
        )}

        {step === 3 &&
          data.kaloumRoads.map((road) => (
            <ChoiceCard
              key={road.id}
              icon="alt-route"
              title={t2(`carpoolDriver.road_${road.id}`)}
              subtitle={t2("carpoolDriver.roadStops", { count: road.stops.length })}
              selected={form.kaloumRoad === road.id}
              onPress={() => {
                set({ kaloumRoad: road.id, originStopId: null, destinationStopId: null });
                setStopPhase("board");
                setStep(4);
              }}
            />
          ))}

        {step === 4 && (
          <StopPicker
            stops={stopsForPhase()}
            selectedId={stopPhase === "board" ? form.originStopId : form.destinationStopId}
            otherGroupLabel={kaloumRoadLabel}
            searchPlaceholder={t2("carpoolDriver.searchStops")}
            noMatchLabel={(query) => t2("carpoolDriver.noStopMatch", { query })}
            resultsCountLabel={(count) => t2("carpoolDriver.stopsFound", { count })}
            stopsCountLabel={(count) => t2("carpoolDriver.stopsCount", { count })}
            onSelect={(stop) => {
              if (stopPhase === "board") {
                set({ originStopId: stop._id, destinationStopId: null });
                setStopPhase("exit");
                return;
              }
              set({ destinationStopId: stop._id });
              setStep(5);
            }}
          />
        )}

        {step === 5 && (
          <>
            <Text style={styles.fieldLabel}>{t2("carpoolDriver.whatTime")}</Text>
            <View style={styles.chipRow}>
              {HOURS.map((h) => {
                const active = form.departureTime === h;
                return (
                  <TouchableOpacity
                    key={h}
                    onPress={() => set({ departureTime: h })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : "transparent",
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.white : colors.text }]}>
                      {h}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>{t2("carpoolDriver.whichDays")}</Text>
            <View style={styles.chipRow}>
              {DAYS.map((d) => {
                const active = form.daysOfWeek.includes(d);
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() =>
                      set({
                        daysOfWeek: active
                          ? form.daysOfWeek.filter((x) => x !== d)
                          : [...form.daysOfWeek, d],
                      })
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: active ? colors.primary : "transparent",
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.white : colors.text }]}>
                      {t2(`carpoolDriver.day_${d}`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>
              {t2("carpoolDriver.howManySeats", { max: car?.totalSeats || 4 })}
            </Text>
            <View style={styles.chipRow}>
              {SEAT_OPTIONS.filter((n) => n <= (car?.totalSeats || 4)).map((n) => {
                const active = form.defaultSeatsOffered === n;
                return (
                  <TouchableOpacity
                    key={n}
                    onPress={() => set({ defaultSeatsOffered: n })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.seatBox,
                      {
                        backgroundColor: active ? colors.primary : "transparent",
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.seatNumber, { color: active ? colors.white : colors.text }]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Only a woman may drive a women-only trip. Men and "prefer not to
                say" never see the switch; a driver never asked is asked here. */}
            {(driverGender === "female" || driverGender == null) && (
              <View style={styles.switchRow}>
                <Icon name="female" size={22} color={colors.placeholder} />
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {t2("carpoolDriver.womenOnly")}
                </Text>
                <Switch value={form.womenOnly} onValueChange={onWomenOnlyChange} />
              </View>
            )}

            {!pricingEnabled && (
              <Text style={[styles.note, { color: colors.placeholder }]}>
                {t2("carpoolDriver.publishNote")}
              </Text>
            )}
          </>
        )}

        {step === 6 && (
          <>
            {!price ? (
              <ActivityIndicator style={styles.priceLoading} color={colors.primary} />
            ) : (
              <>
                <View style={[styles.recommendedBox, { backgroundColor: colors.surfaceVariant ?? colors.overlap }]}>
                  <Text style={[styles.recommendedLabel, { color: colors.placeholder }]}>
                    {t2("carpoolDriver.priceRecommended", { from: price.from, to: price.to })}
                  </Text>
                  <Text style={[styles.recommendedValue, { color: colors.text }]}>
                    {formatGnf(price.recommendedGnf)}
                  </Text>
                </View>

                <Text style={styles.fieldLabel}>{t2("carpoolDriver.priceYours")}</Text>
                <View style={styles.stepperRow}>
                  <TouchableOpacity
                    onPress={() => changePrice(stepPrice(shownPrice, price.step, -1))}
                    accessibilityRole="button"
                    accessibilityLabel={t2("carpoolDriver.priceLower", { step: formatGnf(price.step) })}
                    style={[styles.stepperButton, { borderColor: colors.border }]}
                  >
                    <Icon name="remove" size={28} color={colors.text} />
                  </TouchableOpacity>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[styles.stepperValue, { color: price.allowed ? colors.text : colors.error }]}
                  >
                    {formatGnf(shownPrice)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => changePrice(stepPrice(shownPrice, price.step, 1))}
                    accessibilityRole="button"
                    accessibilityLabel={t2("carpoolDriver.priceHigher", { step: formatGnf(price.step) })}
                    style={[styles.stepperButton, { borderColor: colors.border }]}
                  >
                    <Icon name="add" size={28} color={colors.text} />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.priceUnit, { color: colors.placeholder }]}>
                  {t2("carpoolDriver.pricePerSeat")}
                </Text>

                {price.reason === "aboveCeiling" && (
                  <View style={[styles.ceilingBox, { borderColor: colors.error }]}>
                    <Text style={[styles.ceilingText, { color: colors.text }]}>
                      {t2("carpoolDriver.priceAboveCeiling", {
                        ceiling: formatGnf(price.ceilingGnf),
                        recommended: formatGnf(price.recommendedGnf),
                      })}
                    </Text>
                    <TouchableOpacity onPress={() => changePrice(price.ceilingGnf)} accessibilityRole="button">
                      <Text style={[styles.linkText, { color: colors.primary }]}>
                        {t2("carpoolDriver.priceUseCeiling", { ceiling: formatGnf(price.ceilingGnf) })}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
                {price.reason === "belowMinimum" && (
                  <Text style={[styles.ceilingText, { color: colors.error }]}>
                    {t2("carpoolDriver.priceBelowMinimum", { min: formatGnf(price.minGnf) })}
                  </Text>
                )}

                {price.allowed && price.examples?.length > 0 && (
                  <View style={styles.examples}>
                    <Text style={[styles.examplesTitle, { color: colors.placeholder }]}>
                      {t2("carpoolDriver.priceExamples")}
                    </Text>
                    {price.examples.map((e) => (
                      <View key={`${e.from}-${e.to}`} style={styles.exampleRow}>
                        <Text style={[styles.exampleRoute, { color: colors.text }]} numberOfLines={1}>
                          {e.from} → {e.to}
                        </Text>
                        <Text style={[styles.examplePrice, { color: colors.text }]}>{formatGnf(e.priceGnf)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {form.pricePerSeatGnf !== null && (
                  <TouchableOpacity onPress={() => changePrice(price.recommendedGnf)} accessibilityRole="button">
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      {t2("carpoolDriver.priceBackToRecommended")}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            <Text style={[styles.note, { color: colors.placeholder }]}>
              {t2("carpoolDriver.priceNote")} {t2("carpoolDriver.publishNote")}
            </Text>
          </>
        )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  formContent: { paddingTop: 4 },
  screen: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 20 },
  fieldLabel: { fontSize: 17, fontWeight: "600", marginTop: 16, marginBottom: 12 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 8 },
  chip: {
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dayChip: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { fontSize: 15, fontWeight: "600" },
  seatBox: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  seatNumber: { fontSize: 24, fontWeight: "700" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    marginBottom: 8,
  },
  switchLabel: { flex: 1, fontSize: 16 },
  button: { borderRadius: 12, marginTop: 16 },
  buttonContent: { height: 56 },
  note: { fontSize: 13, textAlign: "center", marginTop: 12, lineHeight: 19 },
  priceLoading: { marginVertical: 32 },
  recommendedBox: { borderRadius: 12, padding: 16, marginTop: 8 },
  recommendedLabel: { fontSize: 14, lineHeight: 20 },
  recommendedValue: { fontSize: 22, fontWeight: "700", marginTop: 4 },
  stepperRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  stepperButton: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValue: { flex: 1, textAlign: "center", fontSize: 28, fontWeight: "700" },
  priceUnit: { textAlign: "center", fontSize: 14, marginTop: 6 },
  ceilingBox: { borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 16, gap: 10 },
  ceilingText: { fontSize: 15, lineHeight: 22 },
  linkText: { fontSize: 15, fontWeight: "600", paddingVertical: 12 },
  examples: { marginTop: 20, gap: 8 },
  examplesTitle: { fontSize: 14 },
  exampleRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  exampleRoute: { flex: 1, fontSize: 15 },
  examplePrice: { fontSize: 15, fontWeight: "600" },
});
