import React, { useRef, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import { FormScreen, footerButtonProps, PhoneCard } from "_organisms";
import { useApp, usePhoneAuth } from "_hooks";
import { Spacing, Typography } from "_styles";
import { t } from "_utils/lang";

const { space, layout } = Spacing;
const errorText = (result) => t(result?.code || result?.error?.code || "phoneAuth.errorGeneric");

// Step 2 of a new rider's sign-up: name, PIN, an optional referral code. The
// number comes from step 1; the SMS code (step 3) confirms it.
export default function RiderSignUp({ navigation, route }) {
  const { colors } = useTheme();
  const app = useApp();
  const auth = usePhoneAuth();
  const phoneNumber = route?.params?.phoneNumber;
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pin, setPin] = useState("");
  const [hidePin, setHidePin] = useState(true);
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState(null);
  const lastNameRef = useRef(null);
  const pinRef = useRef(null);
  const referralRef = useRef(null);

  const canSubmit = firstName.trim() && lastName.trim() && pin.length === 4 && !auth.isLoading;
  const hasTyped = !!(firstName || lastName || pin || referralCode);

  const submit = async () => {
    if (!canSubmit) return;
    setError(null);
    const result = await auth.actions.register({
      phoneNumber,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      pin,
      ...(referralCode.trim() && { referralCode: referralCode.trim() }),
    });
    if (!result?.success || !result.ticket) return setError(errorText(result));
    navigation.navigate("Code", { purpose: "signin", phoneNumber, ticket: result.ticket, resendAfterSeconds: result.resendAfterSeconds });
  };

  const leave = (then) => {
    if (!hasTyped) return then();
    Alert.alert(t("phoneAuth.leaveTitle"), t("phoneAuth.leaveBody"), [
      { text: t("phoneAuth.leaveStay"), style: "cancel" },
      { text: t("phoneAuth.leaveConfirm"), style: "destructive", onPress: then },
    ]);
  };

  return (
    <FormScreen
      header={
        <StepHeader
          step={2}
          totalSteps={3}
          title={t("phoneAuth.signUpTitle")}
          subtitle={t("phoneAuth.signUpSubtitle")}
          onBack={() => leave(() => navigation.navigate("Phone"))}
          onClose={() => leave(() => app.actions.removeApp())}
        />
      }
      footer={
        <Button {...footerButtonProps} onPress={submit} disabled={!canSubmit} loading={auth.isLoading} testID="auth-signup-submit">
          {t("phoneAuth.createAccount")}
        </Button>
      }
    >
      <PhoneCard phoneNumber={phoneNumber} changeLabel={t("phoneAuth.change")} onChange={() => leave(() => navigation.navigate("Phone"))} />

      <FormField
        label={t("phoneAuth.firstName")}
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
        autoComplete="given-name"
        returnKeyType="next"
        maxLength={50}
        autoFocus
        onSubmitEditing={() => lastNameRef.current?.focus()}
        testID="auth-signup-first-name"
      />
      <FormField
        ref={lastNameRef}
        label={t("phoneAuth.lastName")}
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
        autoComplete="family-name"
        returnKeyType="next"
        maxLength={50}
        onSubmitEditing={() => pinRef.current?.focus()}
        style={styles.gap}
      />
      <FormField
        ref={pinRef}
        label={t("phoneAuth.choosePin")}
        hint={t("phoneAuth.choosePinHint")}
        value={pin}
        onChangeText={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        secureTextEntry={hidePin}
        maxLength={4}
        style={styles.gap}
        right={<TextInput.Icon icon={hidePin ? "eye-off" : "eye"} onPress={() => setHidePin(!hidePin)} forceTextInputFocus={false} />}
      />

      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("phoneAuth.optional")}</Text>
      <FormField
        ref={referralRef}
        label={t("phoneAuth.referralCode")}
        hint={t("phoneAuth.referralHint")}
        value={referralCode}
        onChangeText={(v) => setReferralCode(v.toUpperCase())}
        autoCapitalize="characters"
        maxLength={20}
        onSubmitEditing={submit}
      />
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: layout.itemGap },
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
