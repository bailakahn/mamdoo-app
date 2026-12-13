import React, { useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, PhoneInput } from "_molecules";
import FormScreen, { footerButtonProps } from "../FormScreen";
import { Spacing, Typography } from "_styles";

// Step 1 of every sign-in (rider, ride driver, carpool driver): the phone
// number only. `onSubmit(phone)` returns an error text, or nothing when it
// moved on. Labels come from the caller (each app has its own text).
export default function PhoneStep({ labels, onSubmit, onClose, busy, step, totalSteps, initialPhone = "", testIDPrefix = "auth" }) {
  const { colors } = useTheme();
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [error, setError] = useState(null);
  // One request at a time: a quick second tap must not send twice.
  const sendingRef = useRef(false);
  const canSubmit = phoneNumber.length === 9 && !busy;

  const submit = async () => {
    if (!canSubmit || sendingRef.current) return;
    sendingRef.current = true;
    setError(null);
    const message = await onSubmit(phoneNumber);
    sendingRef.current = false;
    if (message) setError(message);
  };

  return (
    <FormScreen
      header={<StepHeader step={step} totalSteps={totalSteps} title={labels.title} subtitle={labels.subtitle} onClose={onClose} />}
      footer={
        <Button {...footerButtonProps} onPress={submit} disabled={!canSubmit} loading={busy} testID={`${testIDPrefix}-phone-continue`}>
          {labels.continue}
        </Button>
      }
    >
      <PhoneInput
        testID={`${testIDPrefix}-phone`}
        value={phoneNumber}
        onChangeText={(v) => {
          setPhoneNumber(v);
          if (error) setError(null);
        }}
        placeholder={labels.placeholder}
        error={!!error}
        autoFocus
        onSubmitEditing={submit}
      />
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
      {!!labels.hint && <Text style={[styles.hint, { color: colors.textSecondary }]}>{labels.hint}</Text>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: { ...Typography.text.caption, marginTop: Spacing.space.sm },
  hint: { ...Typography.text.secondary, marginTop: Spacing.space.md },
});
