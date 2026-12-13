import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Spacing, Typography } from "_styles";

// "Vérifié à l'instant · Tirez vers le bas pour actualiser" under a status the
// person is waiting on: tells them the screen is watching for them, and how to
// check right now. Labels come from the caller (rider and driver text differ).
// labels: { justNow, minutesAgo: (n) => string, pull }
export default function LiveStatusNote({ checkedAt, labels, style }) {
  const { colors } = useTheme();
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  if (!checkedAt) return null;
  const minutes = Math.floor((Date.now() - new Date(checkedAt).getTime()) / 60000);
  const when = minutes < 1 ? labels.justNow : labels.minutesAgo(minutes);

  return (
    <View style={[styles.row, style]} accessibilityLiveRegion="polite">
      <Icon name="sync" size={14} color={colors.textSecondary} />
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        {when} · {labels.pull}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.space.xs },
  text: { ...Typography.text.caption, textAlign: "center", flexShrink: 1 },
});
