import React, { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { Button, OtpInput } from "_atoms";
import { StepHeader } from "_molecules";
import FormScreen, { footerButtonProps } from "../FormScreen";
import { Spacing, Typography } from "_styles";

const RESEND_GAP_SECONDS = 30;
const CODE_LENGTH = 4;

// The SMS code. Submitted as soon as the 4th digit is typed. `onVerify(code)`
// returns an error text, or nothing when it moved on; `onResend()` returns
// { error } or { resendAfterSeconds }.
export default function CodeStep({
  labels,
  onVerify,
  onResend,
  onBack,
  onClose,
  onChangeNumber,
  busy,
  step,
  totalSteps,
  resendAfterSeconds,
  testIDPrefix = "auth",
}) {
  const { colors } = useTheme();
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [resendIn, setResendIn] = useState(resendAfterSeconds || RESEND_GAP_SECONDS);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const resend = async () => {
    setError(null);
    const result = await onResend();
    if (result?.error) return setError(result.error);
    setNotice(labels.resent);
    setResendIn(result?.resendAfterSeconds || RESEND_GAP_SECONDS);
  };

  const submit = async (value = code) => {
    if (value.length !== CODE_LENGTH || submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    setNotice(null);
    const message = await onVerify(value);
    submittingRef.current = false;
    if (message) {
      setCode("");
      setError(message);
    }
  };

  return (
    <FormScreen
      header={<StepHeader step={step} totalSteps={totalSteps} title={labels.title} subtitle={labels.subtitle} onBack={onBack} onClose={onClose} />}
      footer={
        <>
          <Button {...footerButtonProps} onPress={() => submit()} disabled={code.length !== CODE_LENGTH} loading={busy} testID={`${testIDPrefix}-code-continue`}>
            {labels.continue}
          </Button>
          <Button mode="text" onPress={resend} disabled={resendIn > 0} style={styles.secondary}>
            {resendIn > 0 ? labels.resendIn(resendIn) : labels.resend}
          </Button>
        </>
      }
    >
      <OtpInput
        value={code}
        onChange={(value) => {
          setCode(value);
          if (error) setError(null);
          if (value.length === CODE_LENGTH) submit(value);
        }}
        error={!!error}
      />
      {!!error && <Text style={[styles.message, { color: colors.error }]}>{error}</Text>}
      {!!notice && !error && <Text style={[styles.message, { color: colors.primary }]}>{notice}</Text>}
      {!!onChangeNumber && (
        <Button mode="text" onPress={onChangeNumber} style={styles.changeNumber} compact>
          {labels.changeNumber}
        </Button>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  message: { ...Typography.text.caption, marginTop: Spacing.space.md, textAlign: "center" },
  changeNumber: { alignSelf: "center", marginTop: Spacing.space.lg },
  secondary: { marginTop: Spacing.space.xs },
});
