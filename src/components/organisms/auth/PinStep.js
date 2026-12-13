import React, { useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { TextInput } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import FormScreen, { footerButtonProps } from "../FormScreen";
import PhoneCard from "./PhoneCard";
import { Spacing } from "_styles";

const PIN_LENGTH = 4;

// Number + PIN for an account that has one. The PIN is checked as soon as the
// 4th digit is typed. `onSignIn(pin)` and `onForgot()` return an error text, or
// nothing when they moved on.
export default function PinStep({ phoneNumber, labels, onSignIn, onForgot, onChangeNumber, onClose, busy, testIDPrefix = "auth" }) {
  const [pin, setPin] = useState("");
  const [hidePin, setHidePin] = useState(true);
  const [error, setError] = useState(null);
  const [forgotBusy, setForgotBusy] = useState(false);
  const submittingRef = useRef(false);

  const submit = async (value = pin) => {
    if (value.length !== PIN_LENGTH || submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    const message = await onSignIn(value);
    submittingRef.current = false;
    if (message) {
      setPin("");
      setError(message);
    }
  };

  const forgot = async () => {
    setError(null);
    setForgotBusy(true);
    const message = await onForgot();
    setForgotBusy(false);
    if (message) setError(message);
  };

  return (
    <FormScreen
      header={<StepHeader title={labels.title} subtitle={labels.subtitle} onBack={onChangeNumber} onClose={onClose} />}
      footer={
        <>
          <Button
            {...footerButtonProps}
            onPress={() => submit()}
            disabled={pin.length !== PIN_LENGTH || forgotBusy}
            loading={busy && !forgotBusy}
            testID={`${testIDPrefix}-pin-signin`}
          >
            {labels.signIn}
          </Button>
          <Button mode="text" onPress={forgot} loading={forgotBusy} disabled={forgotBusy} style={styles.secondary}>
            {labels.forgot}
          </Button>
        </>
      }
    >
      <PhoneCard phoneNumber={phoneNumber} changeLabel={labels.change} onChange={onChangeNumber} />
      <FormField
        label={labels.pinLabel}
        hint={labels.hint}
        error={error}
        value={pin}
        onChangeText={(v) => {
          const digits = v.replace(/\D/g, "").slice(0, PIN_LENGTH);
          setPin(digits);
          if (error) setError(null);
          if (digits.length === PIN_LENGTH) submit(digits);
        }}
        keyboardType="number-pad"
        secureTextEntry={hidePin}
        maxLength={PIN_LENGTH}
        autoFocus
        testID={`${testIDPrefix}-pin`}
        right={<TextInput.Icon icon={hidePin ? "eye-off" : "eye"} onPress={() => setHidePin(!hidePin)} forceTextInputFocus={false} />}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  secondary: { marginTop: Spacing.space.xs },
});
