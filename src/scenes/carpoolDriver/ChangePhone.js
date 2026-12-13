import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Alert } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { Button, OtpInput } from "_atoms";
import { StepHeader, PhoneInput } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space } = Spacing;
const CODE_LENGTH = 4;

// Changing the number in two steps: the new number, then the code sent to it.
// Nothing changes until that code is typed back.
export default function CarpoolChangePhone({ navigation }) {
  const { colors } = useTheme();
  const carpool = useCarpool();
  const [phase, setPhase] = useState("number");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async () => {
    if (phoneNumber.length !== 9 || busy) return;
    setBusy(true);
    setError(null);
    const result = await carpool.actions.requestPhoneChange(phoneNumber);
    setBusy(false);
    if (!result?.success) return setError(carpool.actions.describeError(result));
    setCode("");
    setResendIn(result.resendAfterSeconds || 30);
    setPhase("code");
  };

  const confirm = async (value = code) => {
    if (value.length !== CODE_LENGTH || submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError(null);
    const result = await carpool.actions.confirmPhoneChange(value);
    setBusy(false);
    submittingRef.current = false;
    if (!result?.success) {
      setCode("");
      return setError(carpool.actions.describeError(result));
    }
    Alert.alert(t2("carpoolDriver.savedTitle"), t2("carpoolDriver.phoneChanged"), [
      { text: t2("carpoolDriver.close"), onPress: () => navigation.goBack() },
    ]);
  };

  const onChangeCode = (value) => {
    setCode(value);
    if (error) setError(null);
    if (value.length === CODE_LENGTH) confirm(value);
  };

  const backToNumber = () => {
    setPhase("number");
    setCode("");
    setError(null);
  };

  return (
    <FormScreen
      header={
        <StepHeader
          step={phase === "number" ? 1 : 2}
          totalSteps={2}
          title={phase === "number" ? t2("carpoolDriver.newNumberTitle") : t2("carpoolDriver.verifyTitle")}
          subtitle={
            phase === "number"
              ? t2("carpoolDriver.newNumberSubtitle")
              : t2("carpoolDriver.newNumberCodeSubtitle", { phone: `+224 ${phoneNumber}` })
          }
          onBack={phase === "code" ? backToNumber : () => navigation.goBack()}
          onClose={() => navigation.goBack()}
        />
      }
      footer={
        phase === "number" ? (
          <Button {...footerButtonProps} onPress={sendCode} loading={busy} disabled={busy || phoneNumber.length !== 9}>
            {t2("carpoolDriver.sendCode")}
          </Button>
        ) : (
          <>
            <Button
              {...footerButtonProps}
              onPress={() => confirm()}
              loading={busy}
              disabled={busy || code.length !== CODE_LENGTH}
            >
              {t2("carpoolDriver.confirmNewNumber")}
            </Button>
            <Button mode="text" onPress={sendCode} disabled={busy || resendIn > 0} style={styles.secondary}>
              {resendIn > 0
                ? t2("carpoolDriver.resendCodeIn", { seconds: resendIn })
                : t2("carpoolDriver.resendCode")}
            </Button>
          </>
        )
      }
    >
      {phase === "number" ? (
        <PhoneInput
          value={phoneNumber}
          onChangeText={(v) => {
            setPhoneNumber(v);
            if (error) setError(null);
          }}
          placeholder={t2("carpoolDriver.phonePlaceholder")}
          error={!!error}
          autoFocus
          onSubmitEditing={sendCode}
        />
      ) : (
        <OtpInput value={code} onChange={onChangeCode} error={!!error} />
      )}
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
      {phase === "number" && (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>{t2("carpoolDriver.newNumberHint")}</Text>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: { ...Typography.text.caption, marginTop: space.sm },
  hint: { ...Typography.text.secondary, marginTop: space.md },
  secondary: { marginTop: space.xs },
});
