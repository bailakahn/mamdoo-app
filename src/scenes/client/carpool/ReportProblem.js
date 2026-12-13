import React, { useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Button } from "_atoms";
import { StepHeader, ChoiceCard, FormField } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks";
import { Spacing } from "_styles";
import { t } from "_utils/lang";

// Reporting a problem with a carpool trip. Only the reasons that make sense for
// what actually happened to this booking are offered — contesting a no-show is
// pointless unless the rider was marked absent. Safety is always available.
// Every outcome is said plainly: a person looks within 48 hours, or the
// automatic verdict, never a vague "thanks for your feedback".
const REASONS = [
  {
    type: "no_show_contested",
    icon: "person-pin-circle",
    key: "noShowContested",
    hintKey: "noShowContestedHint",
    when: (status) => status === "no_show",
  },
  {
    type: "driver_late_contested",
    icon: "schedule",
    key: "driverLateContested",
    when: (status) => ["aboard", "completed", "no_show"].includes(status),
  },
  {
    type: "ride_contested",
    icon: "not-interested",
    key: "rideContested",
    when: (status) => status === "completed",
  },
  {
    type: "unsafe_behaviour",
    icon: "report",
    key: "unsafeBehaviour",
    hintKey: "unsafeBehaviourHint",
    when: () => true,
  },
];

export default function ReportProblem({ navigation, route }) {
  const carpool = useCarpool();
  const { tripId, bookingId, bookingStatus } = route.params || {};
  const reasons = REASONS.filter((r) => !bookingStatus || r.when(bookingStatus));

  const [reason, setReason] = useState(reasons.length === 1 ? reasons[0] : null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const appeal = async (disputeId) => {
    const result = await carpool.actions.appealDispute(disputeId);
    Alert.alert(t("dispute.title"), result?.success ? t("dispute.appealSent") : t("dispute.appealFailed"), [
      { text: t("dispute.ok"), onPress: () => navigation.goBack() },
    ]);
  };

  const submit = async () => {
    if (!reason || busy) return;
    setBusy(true);
    const result = await carpool.actions.raiseDispute({ type: reason.type, tripId, bookingId, note });
    setBusy(false);

    if (!result?.success) {
      const code = result?.error?.code;
      Alert.alert(
        t("dispute.title"),
        code === "errors.carpoolDisputeAlreadyRaised" ? t("dispute.alreadyRaised") : t("dispute.failed")
      );
      return;
    }

    const message = !result.autoResolved
      ? t("dispute.sentHuman")
      : result.dispute?.outcome === "upheld"
      ? t("dispute.sentAuto")
      : t("dispute.sentAutoRejected");

    // Appealing only makes sense once there is a verdict to disagree with, and
    // not when it already went the rider's way — the server enforces the same.
    const canAppeal = result.autoResolved && result.dispute?.outcome !== "upheld";

    Alert.alert(t("dispute.sentTitle"), message, [
      ...(canAppeal ? [{ text: t("dispute.appeal"), onPress: () => appeal(result.dispute._id) }] : []),
      { text: t("dispute.ok"), onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <FormScreen
      header={<StepHeader title={t("dispute.title")} onBack={() => navigation.goBack()} />}
      footer={
        <Button {...footerButtonProps} icon="send" loading={busy} disabled={busy || !reason} onPress={submit}>
          {t("dispute.submit")}
        </Button>
      }
    >
      {reasons.map((r) => (
        <ChoiceCard
          key={r.type}
          icon={r.icon}
          title={t(`dispute.${r.key}`)}
          subtitle={r.hintKey ? t(`dispute.${r.hintKey}`) : undefined}
          selected={reason?.type === r.type}
          onPress={() => setReason(r)}
        />
      ))}

      {!!reason && (
        <FormField
          label={t("dispute.noteLabel")}
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={4}
          maxLength={1000}
          style={styles.note}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: Spacing.space.md },
});
