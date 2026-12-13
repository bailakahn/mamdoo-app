import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Spacing, Typography } from "_styles";

const { layout, space } = Spacing;

// A row of labelled choices where exactly one is picked. Labels say what they
// do, so nobody has to know switch conventions.
// options: [{ value, label, icon? }]
export default function ChoiceChips({ options, value, onChange, wrap = false, testIDPrefix }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, wrap && styles.wrap]}>
      {options.map((option) => {
        const active = value === option.value;
        return (
          <TouchableOpacity
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={testIDPrefix ? `${testIDPrefix}-${option.value}` : undefined}
            style={[
              styles.chip,
              !wrap && styles.grow,
              {
                backgroundColor: active ? colors.primary + "18" : "transparent",
                borderColor: active ? colors.primary : colors.inputBorder,
                borderWidth: active ? 2 : 1,
              },
            ]}
          >
            {!!option.icon && (
              <Icon name={option.icon} size={18} color={active ? colors.primary : colors.placeholder} />
            )}
            <Text style={[styles.label, { color: active ? colors.primary : colors.text }]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.sm },
  wrap: { flexWrap: "wrap" },
  grow: { flex: 1 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    minHeight: layout.minTapTarget,
    paddingHorizontal: space.md,
    borderRadius: layout.radius,
  },
  label: { ...Typography.text.secondary, fontWeight: "600", textAlign: "center" },
});
