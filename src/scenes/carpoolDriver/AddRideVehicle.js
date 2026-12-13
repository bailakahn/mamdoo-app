import React, { useState, useRef } from "react";
import { StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { Button } from "_atoms";
import { StepHeader, FormField, ChoiceChips } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useApp } from "_hooks";
import { useCarpool } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2, lang } from "_utils/lang";

// The reverse direction of covoiturage signup: a carpool driver registering the
// vehicle they would use for ride-hailing, without switching apps to do it.
// Setting a cab alone does not make anyone dispatchable — that still needs ops
// approval and going online, both entirely separate from this screen.
export default function CarpoolAddRideVehicle({ navigation }) {
  const { colors } = useTheme();
  const app = useApp();
  const carpool = useCarpool();

  const [cabTypeId, setCabTypeId] = useState(app.cabTypes?.[0]?._id || null);
  const [model, setModel] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [busy, setBusy] = useState(false);
  const plateRef = useRef(null);

  const canSubmit = !!cabTypeId && model.trim().length > 0 && licensePlate.trim().length > 0;

  const onSubmit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    const result = await carpool.actions.addRideVehicle({
      model: model.trim(),
      licensePlate: licensePlate.trim(),
      cabTypeId,
    });
    setBusy(false);
    if (result?.success) navigation.goBack();
  };

  return (
    <FormScreen
      header={
        <StepHeader
          title={t2("carpoolDriver.addRideVehicle")}
          subtitle={t2("carpoolDriver.addRideVehicleSubtitle")}
          onBack={() => navigation.goBack()}
        />
      }
      footer={
        <Button {...footerButtonProps} onPress={onSubmit} disabled={!canSubmit || busy} loading={busy}>
          {t2("carpoolDriver.continue")}
        </Button>
      }
    >
      <Text style={[styles.label, { color: colors.text }]}>{t2("carpoolDriver.vehicleType")}</Text>
      <ChoiceChips
        wrap
        value={cabTypeId}
        onChange={setCabTypeId}
        options={(app.cabTypes || []).map(({ _id, description }) => ({
          value: _id,
          label: description?.[lang] || description?.fr,
        }))}
      />

      <FormField
        label={t2("carpoolDriver.carModel")}
        value={model}
        onChangeText={setModel}
        autoCapitalize="words"
        returnKeyType="next"
        onSubmitEditing={() => plateRef.current?.focus()}
        style={styles.firstField}
      />
      <FormField
        ref={plateRef}
        label={t2("carpoolDriver.carPlate")}
        value={licensePlate}
        onChangeText={setLicensePlate}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  label: { ...Typography.text.secondary, fontWeight: "600", marginBottom: Spacing.space.sm },
  firstField: { marginTop: Spacing.layout.sectionGap },
});
