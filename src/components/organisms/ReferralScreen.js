import React, { useState } from "react";
import { View, Share, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader, FormField } from "_molecules";
import FormScreen, { footerButtonProps } from "./FormScreen";
import { Spacing, Typography } from "_styles";
import { useReferral, useLiveStatus } from "_hooks";
import { t2 } from "_utils/lang";

const ERROR_KEYS = {
  "errors.referralCodeInvalid": "referral.errorInvalid",
  "errors.referralOwnCode": "referral.errorOwnCode",
  "errors.referralAlreadyApplied": "referral.errorAlreadyApplied",
  "errors.referralTooLate": "referral.errorTooLate",
  "errors.rateLimited": "referral.errorTooMany",
};

// "Mon code", registered as a screen in the rider, ride driver and carpool driver
// navigators, like EmergencyContactsScreen. Shows the person's own code to share
// and, while their account is new, a field to enter the code of whoever
// brought them.
export default function ReferralScreen({ navigation }) {
  const { colors } = useTheme();
  const referral = useReferral();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Opening, return to the app, or a reward notification re-reads it; pull to
  // check now.
  const live = useLiveStatus(() => referral.actions.load(), { poll: false });

  const data = referral.referral;

  const share = () =>
    Share.share({ message: t2("referral.shareMessage", { code: data.code, url: data.shareUrl }) }).catch(() => {});

  const apply = async () => {
    setBusy(true);
    setError(null);
    const result = await referral.actions.applyCode(code.trim());
    setBusy(false);
    if (!result.ok) setError(t2(ERROR_KEYS[result.code] || "referral.errorGeneric"));
  };

  const header = <StepHeader title={t2("referral.title")} onBack={() => navigation.goBack()} />;

  if (!data) {
    return (
      <FormScreen header={header} scroll={false}>
        <View style={styles.center}>
          {referral.isLoading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <>
              <Icon name="cloud-off" size={40} color={colors.placeholder} />
              <Text style={[styles.lead, styles.centerText, { color: colors.text }]}>
                {t2("referral.errorLoad")}
              </Text>
              <Button mode="outlined" icon="refresh" onPress={() => referral.actions.load()} style={styles.retry}>
                {t2("referral.retry")}
              </Button>
            </>
          )}
        </View>
      </FormScreen>
    );
  }

  return (
    <FormScreen
      refreshControl={<RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      header={header}
      footer={
        <Button {...footerButtonProps} icon="share-variant" onPress={share}>
          {t2("referral.share")}
        </Button>
      }
    >
      <Text style={[styles.lead, { color: colors.text }]}>{t2("referral.intro")}</Text>
      <View style={[styles.codeCard, { borderColor: colors.primary, backgroundColor: colors.primary + "10" }]}>
        <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>{t2("referral.yourCode")}</Text>
        <Text selectable accessibilityLabel={data.code.split("").join(" ")} style={[styles.code, { color: colors.text }]}>
          {data.code}
        </Text>
      </View>
      <Text style={[styles.note, { color: colors.textSecondary }]}>{t2("referral.shareNote")}</Text>

      {data.appliedCode ? (
        <View style={[styles.applied, { backgroundColor: colors.primary + "12" }]}>
          <Icon name="check-circle" size={22} color={colors.primary} />
          <Text style={[styles.appliedText, { color: colors.text }]}>
            {t2("referral.applied", { code: data.appliedCode })}
          </Text>
        </View>
      ) : (
        data.canApplyCode && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t2("referral.haveCode")}</Text>
            <Text style={[styles.note, styles.left, { color: colors.textSecondary }]}>
              {t2("referral.haveCodeHint", { days: data.windowDays })}
            </Text>
            <FormField
              label={t2("referral.codeLabel")}
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={20}
              error={error}
              returnKeyType="done"
              onSubmitEditing={() => code.trim().length >= 4 && apply()}
            />
            <Button
              mode="outlined"
              icon="check"
              loading={busy}
              disabled={busy || code.trim().length < 4}
              onPress={apply}
              style={styles.applyButton}
              contentStyle={styles.applyContent}
            >
              {t2("referral.apply")}
            </Button>
          </View>
        )
      )}
    </FormScreen>
  );
}

const { space, layout } = Spacing;

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md },
  centerText: { textAlign: "center" },
  retry: { borderRadius: layout.radius, marginTop: space.sm },
  lead: { ...Typography.text.body, marginTop: space.sm },
  codeCard: { borderWidth: 2, borderStyle: "dashed", borderRadius: layout.radius, paddingVertical: space.xl, alignItems: "center", marginTop: space.xl },
  codeLabel: { ...Typography.text.caption, textTransform: "uppercase", letterSpacing: 1 },
  code: { fontSize: 32, fontWeight: "800", letterSpacing: 3, marginTop: space.sm },
  note: { ...Typography.text.caption, marginTop: space.md, textAlign: "center" },
  left: { textAlign: "left", marginTop: space.xs, marginBottom: space.md },
  section: { marginTop: space.xxxl },
  sectionTitle: Typography.text.sectionTitle,
  applyButton: { borderRadius: layout.radius },
  applyContent: { height: 48 },
  applied: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: layout.radius, padding: space.lg, marginTop: space.xxl },
  appliedText: { flex: 1, ...Typography.text.bodySmall },
});
