import React from "react";
import { View, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";

// Shown instead of covoiturage to people not yet let into the pilot. Labels come
// from the caller: rider and driver copy live in separate translation files.
export default function PilotWaitlist({ status, labels, onJoin, busy = false }) {
  const { colors } = useTheme();
  const onList = status === "waitlisted";
  const revoked = status === "revoked";

  return (
    <View style={styles.wrap}>
      <View style={[styles.icon, { backgroundColor: colors.primary + "18" }]}>
        <Icon name={onList ? "how-to-reg" : "hourglass-top"} size={40} color={colors.primary} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{labels.title}</Text>
      <Text style={[styles.body, { color: colors.text }]}>{revoked ? labels.revoked : labels.body}</Text>

      {onList ? (
        <View style={[styles.done, { backgroundColor: colors.primary + "12" }]}>
          <Icon name="check-circle" size={22} color={colors.primary} />
          <Text style={[styles.doneText, { color: colors.text }]}>{labels.onList}</Text>
        </View>
      ) : (
        !revoked && (
          <Button mode="contained" icon="bell-ring-outline" loading={busy} disabled={busy} onPress={onJoin} style={styles.button} contentStyle={styles.buttonContent}>
            {labels.join}
          </Button>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingHorizontal: 24, paddingVertical: 32, gap: 14 },
  icon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  body: { fontSize: 16, lineHeight: 24, textAlign: "center" },
  done: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, padding: 14, marginTop: 6 },
  doneText: { flex: 1, fontSize: 15, lineHeight: 21 },
  button: { borderRadius: 12, alignSelf: "stretch", marginTop: 6 },
  buttonContent: { height: 56 },
});
