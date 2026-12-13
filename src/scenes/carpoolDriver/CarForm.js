import React, { useState, useEffect, useRef } from "react";
import { Alert, View, StyleSheet, TouchableOpacity } from "react-native";
import { Text, useTheme, Switch } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space, layout } = Spacing;
const SEAT_OPTIONS = [1, 2, 3, 4];

// Registering the car. Asked in the order a rider describes a car — brand, model,
// colour, plate — because that is what they will look for at the stop. Seats are
// big number buttons: it is the one field a driver must get exactly right.
export default function CarpoolCarForm({ navigation, route }) {
  const { colors } = useTheme();
  const carpool = useCarpool();

  // A carId in the route means edit; none means a genuinely new car.
  const { carId } = route.params || {};
  const existing = carId ? carpool.profile?.cars?.find((c) => c._id === carId) || null : null;

  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [totalSeats, setTotalSeats] = useState(null);
  const [year, setYear] = useState("");
  const [airConditioning, setAirConditioning] = useState(false);
  const [busy, setBusy] = useState(false);
  const modelRef = useRef(null);
  const colorRef = useRef(null);
  const plateRef = useRef(null);
  const yearRef = useRef(null);

  useEffect(() => {
    if (!carpool.profile) carpool.actions.loadProfile();
  }, []);

  // The profile this car comes from loads asynchronously, so sync once it arrives.
  useEffect(() => {
    if (!existing) return;
    setMake(existing.make || "");
    setModel(existing.model || "");
    setPlate(existing.plate || "");
    setColor(existing.color || "");
    setTotalSeats(existing.totalSeats || null);
    setYear(existing.year ? String(existing.year) : "");
    setAirConditioning(!!existing.airConditioning);
  }, [existing?._id]);

  // Riders compare a driver's price with the car, so its age is asked for.
  const maxYear = new Date().getFullYear() + 1;
  const yearNumber = Number(year);
  const yearValid = /^\d{4}$/.test(year) && yearNumber >= 1980 && yearNumber <= maxYear;
  const canSave = make.trim() && model.trim() && color.trim() && plate.trim() && totalSeats && yearValid;
  const hasTyped = !existing && !!(make || model || plate || color || year || totalSeats);

  const onClose = () => {
    if (!hasTyped) return navigation.popToTop();
    Alert.alert(t2("carpoolDriver.leaveTitle"), t2("carpoolDriver.leaveBody"), [
      { text: t2("carpoolDriver.leaveStay"), style: "cancel" },
      { text: t2("carpoolDriver.leaveConfirm"), style: "destructive", onPress: () => navigation.popToTop() },
    ]);
  };

  const onSave = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    const result = await carpool.actions.saveCar({
      ...(existing && { carId: existing._id }),
      make: make.trim(),
      model: model.trim(),
      plate: plate.trim(),
      color: color.trim(),
      totalSeats,
      year: yearNumber,
      airConditioning,
    });
    setBusy(false);
    if (!result?.success) return;
    // During set-up the next step is the documents for this car; otherwise go
    // back to wherever the form was opened from.
    if (!existing && !carpool.profile?.onboarding?.hasRequiredDocuments && result.car?._id) {
      navigation.replace("Documents", { carId: result.car._id });
    } else {
      navigation.goBack();
    }
  };

  return (
    <FormScreen
      header={
        <StepHeader
          title={t2("carpoolDriver.carTitle")}
          subtitle={t2("carpoolDriver.carSubtitle")}
          onBack={() => navigation.goBack()}
          onClose={onClose}
        />
      }
      footer={
        <Button {...footerButtonProps} icon="check" loading={busy} disabled={busy || !canSave} onPress={onSave}>
          {t2("carpoolDriver.saveCar")}
        </Button>
      }
    >
      <FormField
        label={t2("carpoolDriver.carMake")}
        value={make}
        onChangeText={setMake}
        autoCapitalize="words"
        returnKeyType="next"
        onSubmitEditing={() => modelRef.current?.focus()}
      />
      <FormField
        ref={modelRef}
        label={t2("carpoolDriver.carModel")}
        value={model}
        onChangeText={setModel}
        autoCapitalize="words"
        returnKeyType="next"
        onSubmitEditing={() => colorRef.current?.focus()}
      />
      <FormField
        ref={colorRef}
        label={t2("carpoolDriver.carColor")}
        value={color}
        onChangeText={setColor}
        autoCapitalize="sentences"
        returnKeyType="next"
        onSubmitEditing={() => plateRef.current?.focus()}
      />
      <FormField
        ref={plateRef}
        label={t2("carpoolDriver.carPlate")}
        value={plate}
        onChangeText={setPlate}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => yearRef.current?.focus()}
      />
      <FormField
        ref={yearRef}
        label={t2("carpoolDriver.carYear")}
        value={year}
        onChangeText={(v) => setYear(v.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        error={year.length === 4 && !yearValid ? t2("carpoolDriver.carYearInvalid", { max: maxYear }) : null}
      />

      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: colors.text }]}>{t2("carpoolDriver.carAirConditioning")}</Text>
        <Switch value={airConditioning} onValueChange={setAirConditioning} />
      </View>

      <Text style={[styles.seatsLabel, { color: colors.text }]}>{t2("carpoolDriver.seatsQuestion")}</Text>
      <Text style={[styles.seatsHint, { color: colors.textSecondary }]}>{t2("carpoolDriver.seatsHint")}</Text>
      <View style={styles.seatsRow}>
        {SEAT_OPTIONS.map((n) => {
          const active = totalSeats === n;
          return (
            <TouchableOpacity
              key={n}
              onPress={() => setTotalSeats(n)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t2("carpoolDriver.seatsCount", { count: n })}
              style={[
                styles.seatBox,
                {
                  borderColor: active ? colors.primary : colors.inputBorder,
                  backgroundColor: active ? colors.primary : "transparent",
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <Text style={[styles.seatNumber, { color: active ? colors.white : colors.text }]}>{n}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {!!existing && (
        <View style={[styles.note, { backgroundColor: colors.warningContainer }]}>
          <Text style={[styles.noteText, { color: colors.onWarningContainer }]}>{t2("carpoolDriver.carReverifyNote")}</Text>
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 48, marginBottom: space.sm },
  switchLabel: { ...Typography.text.body, flex: 1 },
  seatsLabel: { ...Typography.text.sectionTitle, marginTop: space.md },
  seatsHint: { ...Typography.text.secondary, marginTop: space.xs, marginBottom: space.md },
  seatsRow: { flexDirection: "row", gap: space.md, marginBottom: layout.sectionGap },
  seatBox: { flex: 1, height: 64, borderRadius: layout.radius, alignItems: "center", justifyContent: "center" },
  seatNumber: { fontSize: 26, fontWeight: "700" },
  note: { borderRadius: layout.radius, padding: space.md },
  noteText: Typography.text.caption,
});
