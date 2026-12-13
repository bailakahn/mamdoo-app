import React, { useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField, ChoiceChips } from "_molecules";
import { FormScreen, footerButtonProps, PhoneCard } from "_organisms";
import { useApp, usePhoneAuth, useLocation } from "_hooks";
import { Spacing, Typography } from "_styles";
import { t2, lang } from "_utils/lang";

const { space, layout } = Spacing;
const MUNICIPALITIES = ["Dixin", "Kaloum", "Matam", "Matoto", "Ratoma"];
const errorText = (result) => t2(result?.code || result?.error?.code || "phoneAuth.errorGeneric");

// Step 2 of a new ride driver's sign-up, on one scrolling screen: who you are,
// your vehicle, where you work, an optional referral code. The number comes
// from step 1; the SMS code (step 3) confirms it. Documents come after.
export default function DriverSignUp({ navigation, route }) {
  const { colors } = useTheme();
  const app = useApp();
  const auth = usePhoneAuth();
  const location = useLocation();
  const phoneNumber = route?.params?.phoneNumber;

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    pin: "",
    cabTypeId: app.cabTypes?.[0]?._id || null,
    model: "",
    licensePlate: "",
    municipality: "Ratoma",
    neighborhood: "",
    base: "",
    referralCode: "",
  });
  const [hidePin, setHidePin] = useState(true);
  const [error, setError] = useState(null);
  const refs = { lastName: useRef(null), pin: useRef(null), plate: useRef(null), base: useRef(null) };
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const canSubmit =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.pin.length === 4 &&
    form.cabTypeId &&
    form.model.trim() &&
    form.licensePlate.trim() &&
    !auth.isLoading;
  const hasTyped = !!(form.firstName || form.lastName || form.pin || form.model || form.licensePlate);

  const submit = async () => {
    if (!canSubmit) return;
    setError(null);
    const result = await auth.actions.register({
      phoneNumber,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      pin: form.pin,
      cab: { cabTypeId: form.cabTypeId, model: form.model.trim(), licensePlate: form.licensePlate.trim() },
      municipality: form.municipality,
      neighborhood: form.neighborhood.trim(),
      base: form.base.trim(),
      ...(form.referralCode.trim() && { referralCode: form.referralCode.trim() }),
      currentLocation: {
        type: "Point",
        coordinates: [location.location?.longitude || 0, location.location?.latitude || 0],
      },
    });
    if (!result?.success || !result.ticket) return setError(errorText(result));
    navigation.navigate("Code", { purpose: "signin", phoneNumber, ticket: result.ticket, resendAfterSeconds: result.resendAfterSeconds });
  };

  const leave = (then) => {
    if (!hasTyped) return then();
    Alert.alert(t2("phoneAuth.leaveTitle"), t2("phoneAuth.leaveBody"), [
      { text: t2("phoneAuth.leaveStay"), style: "cancel" },
      { text: t2("phoneAuth.leaveConfirm"), style: "destructive", onPress: then },
    ]);
  };

  const section = (label) => <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{label}</Text>;

  return (
    <FormScreen
      header={
        <StepHeader
          step={2}
          totalSteps={3}
          title={t2("phoneAuth.signUpTitle")}
          subtitle={t2("phoneAuth.signUpSubtitle")}
          onBack={() => leave(() => navigation.navigate("Phone"))}
          onClose={() => leave(() => app.actions.removeApp())}
        />
      }
      footer={
        <Button {...footerButtonProps} onPress={submit} disabled={!canSubmit} loading={auth.isLoading} testID="auth-signup-submit">
          {t2("phoneAuth.createAccount")}
        </Button>
      }
    >
      <PhoneCard phoneNumber={phoneNumber} changeLabel={t2("phoneAuth.change")} onChange={() => leave(() => navigation.navigate("Phone"))} />

      {section(t2("phoneAuth.sectionYou"))}
      <FormField
        label={t2("phoneAuth.firstName")}
        value={form.firstName}
        onChangeText={set("firstName")}
        autoCapitalize="words"
        returnKeyType="next"
        maxLength={50}
        onSubmitEditing={() => refs.lastName.current?.focus()}
        testID="auth-signup-first-name"
      />
      <FormField
        ref={refs.lastName}
        label={t2("phoneAuth.lastName")}
        value={form.lastName}
        onChangeText={set("lastName")}
        autoCapitalize="words"
        returnKeyType="next"
        maxLength={50}
        onSubmitEditing={() => refs.pin.current?.focus()}
        style={styles.gap}
      />
      <FormField
        ref={refs.pin}
        label={t2("phoneAuth.choosePin")}
        hint={t2("phoneAuth.choosePinHint")}
        value={form.pin}
        onChangeText={(v) => set("pin")(v.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        secureTextEntry={hidePin}
        maxLength={4}
        style={styles.gap}
        right={<TextInput.Icon icon={hidePin ? "eye-off" : "eye"} onPress={() => setHidePin(!hidePin)} forceTextInputFocus={false} />}
      />

      {section(t2("phoneAuth.sectionVehicle"))}
      <Text style={[styles.question, { color: colors.text }]}>{t2("phoneAuth.cabType")}</Text>
      <ChoiceChips
        wrap
        testIDPrefix="auth-signup-cab-type"
        options={(app.cabTypes || []).map(({ _id, description }) => ({ value: _id, label: description?.[lang || "fr"] || description?.fr }))}
        value={form.cabTypeId}
        onChange={set("cabTypeId")}
      />
      <FormField
        label={t2("phoneAuth.cabModel")}
        hint={t2("phoneAuth.cabModelHint")}
        value={form.model}
        onChangeText={set("model")}
        autoCapitalize="words"
        returnKeyType="next"
        maxLength={40}
        onSubmitEditing={() => refs.plate.current?.focus()}
        style={styles.gapLarge}
      />
      <FormField
        ref={refs.plate}
        label={t2("phoneAuth.licensePlate")}
        value={form.licensePlate}
        onChangeText={(v) => set("licensePlate")(v.toUpperCase())}
        autoCapitalize="characters"
        maxLength={20}
        style={styles.gap}
      />

      {section(t2("phoneAuth.sectionZone"))}
      <Text style={[styles.question, { color: colors.text }]}>{t2("phoneAuth.municipality")}</Text>
      <ChoiceChips wrap options={MUNICIPALITIES.map((m) => ({ value: m, label: m }))} value={form.municipality} onChange={set("municipality")} />
      <View style={styles.gapLarge}>
        <FormField
          label={t2("phoneAuth.neighborhood")}
          value={form.neighborhood}
          onChangeText={set("neighborhood")}
          autoCapitalize="words"
          returnKeyType="next"
          maxLength={60}
          onSubmitEditing={() => refs.base.current?.focus()}
        />
        <FormField
          ref={refs.base}
          label={t2("phoneAuth.base")}
          hint={t2("phoneAuth.baseHint")}
          value={form.base}
          onChangeText={set("base")}
          autoCapitalize="sentences"
          maxLength={60}
          style={styles.gap}
        />
      </View>

      {section(t2("phoneAuth.optional"))}
      <FormField
        label={t2("phoneAuth.referralCode")}
        hint={t2("phoneAuth.referralHint")}
        value={form.referralCode}
        onChangeText={(v) => set("referralCode")(v.toUpperCase())}
        autoCapitalize="characters"
        maxLength={20}
      />
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: layout.itemGap },
  gapLarge: { marginTop: space.lg },
  question: { ...Typography.text.bodySmall, fontWeight: "600", marginBottom: space.sm },
  sectionLabel: {
    ...Typography.text.caption,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: layout.sectionGap,
    marginBottom: space.sm,
  },
  error: { ...Typography.text.caption, marginTop: space.md },
});
