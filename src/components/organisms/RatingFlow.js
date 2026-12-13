import React, { useState, useCallback } from "react";
import { View, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader, StarPicker, FormField } from "_molecules";
import { Spacing, Typography } from "_styles";
import FormScreen, { footerButtonProps } from "./FormScreen";

const { space, layout } = Spacing;

// Rating after carpool trips, shared by riders (rating their driver) and drivers
// (rating each passenger). One person at a time, always skippable, never lost:
// a failed send says so and stays on the same person.
//
// tr: the side's translate function. ns: its copy namespace ("rate" or
// "rateDriver"), with titleKey naming the per-person question.
export default function RatingFlow({ tr, ns, titleKey, loadPending, submitRating, onClose }) {
  const { colors } = useTheme();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failedToLoad, setFailedToLoad] = useState(false);
  const [score, setScore] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await loadPending();
    setFailedToLoad(list === null);
    setPending(list || []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const current = pending[0];

  const next = () => {
    setScore(0);
    setNote("");
    const remaining = pending.slice(1);
    setPending(remaining);
    if (!remaining.length) onClose();
  };

  const submit = async () => {
    if (busy || !score) return;
    setBusy(true);
    const result = await submitRating({ tripId: current.tripId, rateeId: current.rateeId, score, note });
    setBusy(false);
    if (!result?.success) {
      Alert.alert(tr(`${ns}.submitFailedTitle`), tr(`${ns}.submitFailed`));
      return;
    }
    next();
  };

  if (loading) {
    return (
      <View style={[styles.screen, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!current) {
    return (
      <FormScreen
        header={<StepHeader title={tr(failedToLoad ? `${ns}.loadFailedTitle` : `${ns}.noneTitle`)} onClose={onClose} />}
        scroll={false}
        footer={
          failedToLoad ? (
            <Button {...footerButtonProps} icon="refresh" onPress={load}>
              {tr("referral.retry")}
            </Button>
          ) : (
            <Button {...footerButtonProps} onPress={onClose}>
              {tr(`${ns}.done`)}
            </Button>
          )
        }
      >
        <View style={styles.center}>
          <Icon
            name={failedToLoad ? "cloud-off" : "check-circle-outline"}
            size={48}
            color={failedToLoad ? colors.placeholder : colors.successStrong}
          />
          <Text style={[styles.empty, { color: colors.textSecondary }]}>
            {tr(failedToLoad ? `${ns}.loadFailed` : `${ns}.noneHint`)}
          </Text>
        </View>
      </FormScreen>
    );
  }

  const labels = [1, 2, 3, 4, 5].map((n) => tr(`${ns}.star${n}`));

  return (
    <FormScreen
      header={
        <StepHeader
          title={tr(`${ns}.${titleKey}`, { name: current.name })}
          subtitle={pending.length > 1 ? tr(`${ns}.remainingCount`, { count: pending.length }) : undefined}
          onClose={onClose}
        />
      }
      footer={
        <>
          <Button
            {...footerButtonProps}
            icon="check"
            loading={busy}
            disabled={busy || !score}
            onPress={submit}
            testID="rating-submit"
          >
            {tr(`${ns}.submit`)}
          </Button>
          <Button mode="text" onPress={next} disabled={busy} style={styles.skip}>
            {tr(`${ns}.skip`)}
          </Button>
        </>
      }
      contentStyle={styles.content}
    >
      <StarPicker value={score} onChange={setScore} labels={labels} />
      {score > 0 && (
        <FormField
          label={tr(`${ns}.noteLabel`)}
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={3}
          maxLength={500}
          style={styles.note}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xxl },
  empty: { ...Typography.text.bodySmall, textAlign: "center" },
  content: { paddingTop: space.xl },
  note: { marginTop: layout.sectionGap },
  skip: { marginTop: space.xs },
});
