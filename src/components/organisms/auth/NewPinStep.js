import React, { useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import FormScreen, { footerButtonProps } from "../FormScreen";
import { Spacing, Typography } from "_styles";

const digits = (v) => v.replace(/\D/g, "").slice(0, 4);

// Last step of "Code PIN oublié ?": choose a new PIN twice. `onSave(pin)`
// returns an error text, or nothing when it moved on.
export default function NewPinStep({ labels, onSave, onBack, onClose, busy, testIDPrefix = "auth" }) {
  const { colors } = useTheme();
  const [pin, setPin] = useState("");
  const [repeat, setRepeat] = useState("");
  const [hide, setHide] = useState(true);
  const [error, setError] = useState(null);
  const repeatRef = useRef(null);

  const mismatch = repeat.length === 4 && repeat !== pin;
  const canSave = pin.length === 4 && repeat === pin && !busy;

  const save = async () => {
    if (!canSave) return;
    setError(null);
    const message = await onSave(pin);
    if (message) setError(message);
  };

  return (
    <FormScreen
      header={<StepHeader title={labels.title} subtitle={labels.subtitle} onBack={onBack} onClose={onClose} />}
      footer={
        <Button {...footerButtonProps} onPress={save} disabled={!canSave} loading={busy} testID={`${testIDPrefix}-new-pin-save`}>
          {labels.save}
        </Button>
      }
    >
      <FormField
        label={labels.newPin}
        hint={labels.hint}
        value={pin}
        onChangeText={(v) => {
          const next = digits(v);
          setPin(next);
          if (next.length === 4) repeatRef.current?.focus();
        }}
        keyboardType="number-pad"
        secureTextEntry={hide}
        maxLength={4}
        autoFocus
        right={<TextInput.Icon icon={hide ? "eye-off" : "eye"} onPress={() => setHide(!hide)} forceTextInputFocus={false} />}
      />
      <FormField
        ref={repeatRef}
        label={labels.repeat}
        error={mismatch ? labels.mismatch : null}
        value={repeat}
        onChangeText={(v) => setRepeat(digits(v))}
        keyboardType="number-pad"
        secureTextEntry={hide}
        maxLength={4}
        onSubmitEditing={save}
        style={styles.gap}
      />
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: Spacing.layout.itemGap },
  error: { ...Typography.text.caption, marginTop: Spacing.space.md },
});
