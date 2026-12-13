import React, { useState } from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { Spacing, Typography } from "_styles";

const { layout, space } = Spacing;

// Guinean phone number field: fixed +224 prefix and 9 digits, the same look as
// the client login screen.
export default function PhoneInput({ value, onChangeText, placeholder, error = false, autoFocus, onSubmitEditing, testID }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.error : focused ? colors.primary : colors.inputBorder;

  return (
    <View style={[styles.wrap, { borderColor, borderWidth: focused || error ? 2 : 1 }]}>
      <Text style={[styles.prefix, { color: colors.text }]}>+224</Text>
      <View style={[styles.divider, { backgroundColor: colors.divider }]} />
      <TextInput
        testID={testID}
        style={[styles.field, { color: colors.text }]}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        value={value}
        onChangeText={(v) => onChangeText(v.replace(/\D/g, "").slice(0, 9))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        maxLength={9}
        autoFocus={autoFocus}
        returnKeyType="done"
        onSubmitEditing={onSubmitEditing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: layout.radius,
    height: layout.primaryButtonHeight,
  },
  prefix: { ...Typography.text.bodySmall, fontWeight: "600", paddingHorizontal: space.lg },
  divider: { width: 1, height: space.xxxl },
  field: { flex: 1, paddingHorizontal: space.md, ...Typography.text.body },
});
