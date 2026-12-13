import React, { useRef, useState } from "react";
import { Alert } from "react-native";
import { TextInput } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";

const digits = (v) => v.replace(/\D/g, "").slice(0, 4);

// Changing the 4-digit PIN. The current PIN is asked first, so someone holding an
// unlocked phone cannot change it; the new one is typed twice.
export default function CarpoolChangePin({ navigation }) {
  const carpool = useCarpool();
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [repeatPin, setRepeatPin] = useState("");
  const [hidden, setHidden] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const newRef = useRef(null);
  const repeatRef = useRef(null);

  const mismatch = repeatPin.length === 4 && repeatPin !== newPin;
  const canSave = currentPin.length === 4 && newPin.length === 4 && repeatPin === newPin;

  const onSave = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    setError(null);
    const result = await carpool.actions.changePin({ currentPin, newPin });
    setBusy(false);
    if (!result?.success) return setError(carpool.actions.describeError(result));
    Alert.alert(t2("carpoolDriver.savedTitle"), t2("carpoolDriver.pinChanged"), [
      { text: t2("carpoolDriver.close"), onPress: () => navigation.goBack() },
    ]);
  };

  const eye = <TextInput.Icon icon={hidden ? "eye-off" : "eye"} onPress={() => setHidden(!hidden)} forceTextInputFocus={false} />;

  return (
    <FormScreen
      header={
        <StepHeader
          title={t2("carpoolDriver.changePinTitle")}
          subtitle={t2("carpoolDriver.changePinSubtitle")}
          onBack={() => navigation.goBack()}
        />
      }
      footer={
        <Button {...footerButtonProps} icon="check" onPress={onSave} loading={busy} disabled={!canSave || busy}>
          {t2("carpoolDriver.saveNewPin")}
        </Button>
      }
    >
      <FormField
        label={t2("carpoolDriver.currentPin")}
        value={currentPin}
        onChangeText={(v) => {
          setCurrentPin(digits(v));
          if (error) setError(null);
        }}
        keyboardType="number-pad"
        secureTextEntry={hidden}
        maxLength={4}
        autoFocus
        right={eye}
        error={error}
        returnKeyType="next"
        onSubmitEditing={() => newRef.current?.focus()}
      />
      <FormField
        ref={newRef}
        label={t2("carpoolDriver.newPin")}
        hint={t2("carpoolDriver.pinHint")}
        value={newPin}
        onChangeText={(v) => setNewPin(digits(v))}
        keyboardType="number-pad"
        secureTextEntry={hidden}
        maxLength={4}
        returnKeyType="next"
        onSubmitEditing={() => repeatRef.current?.focus()}
      />
      <FormField
        ref={repeatRef}
        label={t2("carpoolDriver.repeatPin")}
        value={repeatPin}
        onChangeText={(v) => setRepeatPin(digits(v))}
        keyboardType="number-pad"
        secureTextEntry={hidden}
        maxLength={4}
        error={mismatch ? t2("carpoolDriver.pinMismatch") : null}
        returnKeyType="done"
        onSubmitEditing={onSave}
      />
    </FormScreen>
  );
}
