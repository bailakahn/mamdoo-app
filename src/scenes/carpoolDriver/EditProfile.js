import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useApp } from "_hooks";
import { useCarpool } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space, layout } = Spacing;

// "+224 620 00 00 01"
const formatPhone = (n = "") => (n.length === 9 ? `+224 ${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7)}` : n);

// The driver's own details. The name can be corrected until Mamdoo has checked it
// against the driver's ID; after that riders rely on it, so a change goes through
// support. Number and PIN each have their own screen, because both need proof.
export default function CarpoolEditProfile({ navigation }) {
  const { colors } = useTheme();
  const app = useApp();
  const carpool = useCarpool();
  const me = carpool.profile?.me || {};
  const locked = !!carpool.profile?.onboarding?.verified;

  const [firstName, setFirstName] = useState(me.firstName || "");
  const [lastName, setLastName] = useState(me.lastName || "");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const lastNameRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      carpool.actions.loadProfile();
    }, [])
  );

  // The profile arrives after the first render.
  useEffect(() => {
    setFirstName(me.firstName || "");
    setLastName(me.lastName || "");
  }, [me.firstName, me.lastName]);

  const changed =
    firstName.trim() !== (me.firstName || "") || lastName.trim() !== (me.lastName || "");
  const canSave = !locked && changed && firstName.trim() && lastName.trim();

  const onSave = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    setError(null);
    const result = await carpool.actions.editName({ firstName: firstName.trim(), lastName: lastName.trim() });
    setBusy(false);
    if (!result?.success) return setError(carpool.actions.describeError(result));
    Alert.alert(t2("carpoolDriver.savedTitle"), t2("carpoolDriver.nameSaved"));
  };

  const Row = ({ icon, label, value, onPress }) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <Icon name={icon} size={22} color={colors.primary} />
      <View style={styles.flex}>
        <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.rowValue, { color: colors.text }]}>{value}</Text>
      </View>
      <Icon name="chevron-right" size={22} color={colors.placeholder} />
    </TouchableOpacity>
  );

  return (
    <FormScreen
      header={<StepHeader title={t2("carpoolDriver.myDetails")} onBack={() => navigation.goBack()} />}
      footer={
        !locked ? (
          <Button {...footerButtonProps} icon="check" loading={busy} disabled={!canSave || busy} onPress={onSave}>
            {t2("carpoolDriver.saveName")}
          </Button>
        ) : null
      }
    >
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.nameSection")}</Text>
      {locked ? (
        <>
          <View style={[styles.row, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Icon name="badge" size={22} color={colors.primary} />
            <Text style={[styles.rowValue, styles.flex, { color: colors.text }]}>
              {[me.firstName, me.lastName].filter(Boolean).join(" ")}
            </Text>
            <Icon name="lock-outline" size={20} color={colors.placeholder} />
          </View>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>{t2("carpoolDriver.nameLockedHint")}</Text>
          <Button mode="text" icon="phone" onPress={() => app.actions.call()} style={styles.callButton}>
            {t2("carpoolDriver.callMamdoo")}
          </Button>
        </>
      ) : (
        <>
          <FormField
            label={t2("carpoolDriver.firstName")}
            value={firstName}
            onChangeText={setFirstName}
            autoCapitalize="words"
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
            returnKeyType="done"
            onSubmitEditing={onSave}
            error={error}
          />
        </>
      )}

      <Text style={[styles.sectionLabel, styles.sectionGap, { color: colors.textSecondary }]}>
        {t2("carpoolDriver.signInSection")}
      </Text>
      <Row
        icon="phone-iphone"
        label={t2("carpoolDriver.phoneNumber")}
        value={formatPhone(me.phoneNumber)}
        onPress={() => navigation.navigate("CarpoolChangePhone")}
      />
      <Row
        icon="pin"
        label={t2("carpoolDriver.pinLabel")}
        value="••••"
        onPress={() => navigation.navigate("CarpoolChangePin")}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  sectionGap: { marginTop: layout.sectionGap },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderRadius: layout.radius,
    padding: space.md,
    minHeight: 64,
    marginBottom: space.sm,
  },
  rowLabel: Typography.text.caption,
  rowValue: { ...Typography.text.body, fontWeight: "600" },
  hint: { ...Typography.text.caption, marginTop: space.xs },
  callButton: { alignSelf: "flex-start", marginTop: space.xs },
});
