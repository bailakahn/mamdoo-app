import React from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { Spacing, Typography } from "_styles";
import { formatPhone } from "_utils/phone";

const { space, layout } = Spacing;

// The number being signed in with, and a way to change it, at the top of the
// steps that follow the phone step.
export default function PhoneCard({ phoneNumber, changeLabel, onChange }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: colors.primary + "18" }]}>
        <Icon name="phone-iphone" size={20} color={colors.primary} />
      </View>
      <Text style={[styles.text, { color: colors.text }]}>{formatPhone(phoneNumber)}</Text>
      {!!onChange && (
        <Button mode="text" compact onPress={onChange}>
          {changeLabel}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderRadius: layout.radius,
    paddingVertical: space.sm,
    paddingLeft: space.md,
    paddingRight: space.xs,
    marginBottom: layout.sectionGap,
    minHeight: layout.minTapTarget + space.sm,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  text: { ...Typography.text.body, fontWeight: "600", flex: 1 },
});
