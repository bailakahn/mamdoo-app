import React, { useRef, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField, ChoiceChips } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useApp } from "_hooks";
import { useCarpoolAuth } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

export default function CarpoolCompleteProfile() {
  const { colors } = useTheme();
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pin, setPin] = useState("");
  const [hidePin, setHidePin] = useState(true);
  const [gender, setGender] = useState(null);
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState(null);
  const lastNameRef = useRef(null);
  const pinRef = useRef(null);
  const referralRef = useRef(null);

  const canSubmit =
    firstName.trim().length > 0 && lastName.trim().length > 0 && pin.length === 4 && !!gender;
  const hasTyped = !!(firstName || lastName || pin || gender || referralCode);

  // No explicit navigation on success: completing the profile updates the
  // stored session, and the root — which only renders this Auth stack while the
  // session is incomplete — re-evaluates and swaps to the Home tabs on its own.
  const onSubmit = async () => {
    if (!canSubmit) return;
    setError(null);
    const result = await carpoolAuth.actions.completeProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      pin,
      gender,
      referralCode: referralCode.trim(),
    });
    if (!result?.success) {
      setError(t2(result?.error?.code || result?.code || "carpoolDriver.errorGeneric"));
    }
  };

  const onClose = () => {
    if (!hasTyped) return app.actions.removeApp();
    Alert.alert(t2("carpoolDriver.leaveTitle"), t2("carpoolDriver.leaveBody"), [
      { text: t2("carpoolDriver.leaveStay"), style: "cancel" },
      { text: t2("carpoolDriver.leaveConfirm"), style: "destructive", onPress: () => app.actions.removeApp() },
    ]);
  };

  return (
    <FormScreen
      header={
        <StepHeader
          step={3}
          totalSteps={3}
          title={t2("carpoolDriver.profileTitle")}
          subtitle={t2("carpoolDriver.profileSubtitle")}
          onClose={onClose}
        />
      }
      footer={
        <Button
          {...footerButtonProps}
          onPress={onSubmit}
          disabled={!canSubmit || carpoolAuth.isLoading}
          loading={carpoolAuth.isLoading}
          testID="carpool-profile-continue"
        >
          {t2("carpoolDriver.continue")}
        </Button>
      }
    >
      <FormField
        label={t2("carpoolDriver.firstName")}
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
        autoComplete="given-name"
        returnKeyType="next"
        onSubmitEditing={() => lastNameRef.current?.focus()}
      />
      <FormField
        ref={lastNameRef}
        label={t2("carpoolDriver.lastName")}
        hint={t2("carpoolDriver.lastNameHint")}
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
        autoComplete="family-name"
        returnKeyType="next"
        onSubmitEditing={() => pinRef.current?.focus()}
      />
      <Text style={[styles.question, { color: colors.text }]}>{t2("profile.gender")}</Text>
      <ChoiceChips
        testIDPrefix="carpool-profile-gender"
        value={gender}
        onChange={setGender}
        options={[
          { value: "female", label: t2("profile.genderFemale") },
          { value: "male", label: t2("profile.genderMale") },
          { value: "undisclosed", label: t2("profile.genderUndisclosed") },
        ]}
      />
      <Text style={[styles.questionHint, { color: colors.textSecondary }]}>
        {t2("carpoolDriver.genderHint")}
      </Text>

      <FormField
        ref={pinRef}
        label={t2("carpoolDriver.choosePin")}
        hint={t2("carpoolDriver.pinHint")}
        value={pin}
        onChangeText={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        secureTextEntry={hidePin}
        maxLength={4}
        right={
          <TextInput.Icon
            icon={hidePin ? "eye-off" : "eye"}
            onPress={() => setHidePin(!hidePin)}
            forceTextInputFocus={false}
          />
        }
      />
      <FormField
        ref={referralRef}
        label={t2("form.referralCode")}
        value={referralCode}
        onChangeText={(v) => setReferralCode(v.toUpperCase())}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />

      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  question: { ...Typography.text.secondary, fontWeight: "600", marginBottom: Spacing.space.sm },
  questionHint: { ...Typography.text.caption, marginTop: Spacing.space.xs, marginBottom: Spacing.space.lg },
  error: { ...Typography.text.caption, marginTop: Spacing.space.xs },
});
