import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Spacing, Typography } from "_styles";
import { t } from "_utils/lang";

const { space, layout } = Spacing;

// "Course | Covoiturage" on the rider side. It shows where the rider is, it does
// not store a mode: the ride home passes active="course", the carpool home
// active="covoiturage", and each side opens the other screen. Nothing to get
// out of sync when a screen is closed some other way (back, swipe, ✕).
//
// Ride-hailing stays the left-hand option: the existing product must not feel
// demoted by a new one.
export default function ModeSwitch({ active, onCourse, onCovoiturage, style }) {
  const { colors } = useTheme();

  const options = [
    { key: "course", label: t("carpool.modeCourse"), icon: "local-taxi", onPress: onCourse },
    { key: "covoiturage", label: t("carpool.modeCovoiturage"), icon: "groups", onPress: onCovoiturage },
  ];

  return (
    <View style={[styles.wrap, { backgroundColor: colors.overlap }, style]}>
      {options.map((option) => {
        const selected = active === option.key;
        return (
          <TouchableOpacity
            key={option.key}
            onPress={selected ? undefined : option.onPress}
            disabled={selected}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            testID={`mode-${option.key}`}
            style={[styles.option, selected && { backgroundColor: colors.primary }]}
          >
            {/* Icon always paired with a word: never icon-only for a primary control. */}
            <Icon name={option.icon} size={20} color={selected ? colors.white : colors.text} />
            <Text style={[styles.label, { color: selected ? colors.white : colors.text }]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    width: "100%",
    borderRadius: layout.radius - 2,
    padding: space.xs,
    gap: space.xs,
  },
  option: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    // Large enough to hit without precision.
    height: 46,
    borderRadius: 9,
  },
  label: { ...Typography.text.bodySmall, fontWeight: "600" },
});
