import React, { useState, useCallback } from "react";
import { View, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader, ChoiceChips } from "_molecules";
import { useCarpool } from "_hooks/carpoolDriver";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import { formatGnf } from "_utils/carpoolPrice";
import { formatTime, dayLabel } from "_utils/carpoolTime";

const { space, layout } = Spacing;

const formatAbs = (value) => formatGnf(Math.abs(value || 0));
const formatDate = (iso) => new Date(iso).toISOString().slice(0, 10);

// Ledger lines, each with a colour role from the theme rather than a fixed hex.
const ENTRY_COPY = {
  accrual: { icon: "arrow-upward", tone: "error", key: "carpoolDriver.entryCommission" },
  settlement: { icon: "arrow-downward", tone: "success", key: "carpoolDriver.entryPayment" },
  adjustment: { icon: "tune", tone: "neutral", key: "carpoolDriver.entryAdjustment" },
  riderCredit: { icon: "card-giftcard", tone: "success", key: "carpoolDriver.entryRiderCredit" },
  reward: { icon: "emoji-events", tone: "success", key: "carpoolDriver.entryReward" },
};

// The driver's money, in the order they care about it: what they earned (fares
// collected minus Mamdoo's commission), then what they owe Mamdoo, then why.
// Riders pay cash directly, so the balance is a debt to settle, not a payout —
// the two are shown separately and named plainly.
export default function CarpoolEarnings() {
  const { colors } = useTheme();
  const carpool = useCarpool();

  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("week");

  const load = useCallback(() => {
    setLoading(true);
    carpool.actions.getBalance().then((result) => {
      setBalance(result?.success === false ? null : result);
      setLoading(false);
    });
  }, []);

  useFocusEffect(load);

  const toneColor = (tone) =>
    tone === "error" ? colors.error : tone === "success" ? colors.successStrong : colors.textSecondary;

  const header = <StepHeader title={t2("carpoolDriver.earningsTitle")} />;

  if (loading) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (!balance) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {header}
        <View style={styles.center}>
          <Icon name="cloud-off" size={40} color={colors.placeholder} />
          <Text style={[styles.emptyCentered, { color: colors.text }]}>{t2("carpoolDriver.earningsLoadError")}</Text>
          <Button mode="outlined" icon="refresh" onPress={load} style={styles.retry}>
            {t2("referral.retry")}
          </Button>
        </View>
      </View>
    );
  }

  const blocked = balance.publicationBlocked;
  const totals = balance.earnings?.totals?.[period] || { trips: 0, riders: 0, faresGnf: 0, commissionGnf: 0, netGnf: 0 };
  const recentTrips = balance.earnings?.trips || [];
  const owes = (balance.balanceGnf || 0) >= 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {header}
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: space.xxl }]}>
        {/* What the driver earned. */}
        <ChoiceChips
          value={period}
          onChange={setPeriod}
          options={[
            { value: "week", label: t2("carpoolDriver.periodWeek") },
            { value: "month", label: t2("carpoolDriver.periodMonth") },
          ]}
        />
        <View style={[styles.hero, { backgroundColor: colors.primary + "12" }]}>
          <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.earnedForYou")}</Text>
          <Text style={[styles.heroValue, { color: colors.text }]}>{formatGnf(totals.netGnf)}</Text>
          <Text style={[styles.heroHint, { color: colors.textSecondary }]}>
            {t2("carpoolDriver.earnedTrips", { count: totals.trips })} · {t2("carpoolDriver.earnedRiders", { count: totals.riders })}
          </Text>
          <View style={[styles.breakdown, { borderTopColor: colors.divider }]}>
            <Line label={t2("carpoolDriver.faresCollected")} value={formatGnf(totals.faresGnf)} colors={colors} />
            <Line label={t2("carpoolDriver.mamdooCommission")} value={`− ${formatGnf(totals.commissionGnf)}`} colors={colors} />
          </View>
        </View>

        {/* What the driver owes Mamdoo, or what Mamdoo owes them. */}
        <View
          style={[
            styles.balanceBox,
            { borderColor: blocked ? colors.error : colors.border },
            blocked && { backgroundColor: colors.dangerContainer },
          ]}
        >
          <View style={styles.flex}>
            <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
              {owes ? t2("carpoolDriver.youOwe") : t2("carpoolDriver.mamdooOwesYou")}
            </Text>
            <Text style={[styles.balanceValue, { color: blocked ? colors.onDangerContainer : colors.text }]}>
              {formatAbs(balance.balanceGnf)}
            </Text>
            {!owes ? (
              <Text style={[styles.balanceHint, { color: colors.textSecondary }]}>{t2("carpoolDriver.mamdooOwesYouHint")}</Text>
            ) : blocked ? (
              <Text style={[styles.balanceHint, { color: colors.onDangerContainer }]}>{t2("carpoolDriver.blockedHint")}</Text>
            ) : (
              balance.remainingBeforeBlockGnf != null && (
                <Text style={[styles.balanceHint, { color: colors.textSecondary }]}>
                  {t2("carpoolDriver.remainingHint", { amount: formatGnf(balance.remainingBeforeBlockGnf) })}
                </Text>
              )
            )}
          </View>
        </View>

        <View style={[styles.howBox, { backgroundColor: colors.overlap }]}>
          <Icon name="info-outline" size={20} color={colors.placeholder} />
          <Text style={[styles.howText, { color: colors.text }]}>{t2("carpoolDriver.howSettle")}</Text>
        </View>

        {/* Per trip, most recent first. */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.recentTrips")}</Text>
        {recentTrips.length === 0 ? (
          <Text style={[styles.empty, { color: colors.textSecondary }]}>{t2("carpoolDriver.noCompletedTrips")}</Text>
        ) : (
          recentTrips.map((trip) => (
            <View key={String(trip.tripId)} style={[styles.tripRow, { borderBottomColor: colors.divider }]}>
              <View style={styles.flex}>
                <Text style={[styles.tripWhen, { color: colors.text }]}>
                  {dayLabel(trip.departureAt, t2)} · {formatTime(trip.departureAt)}
                </Text>
                <Text style={[styles.tripMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {[trip.from, trip.to].filter(Boolean).join(" → ")} · {t2("carpoolDriver.earnedRiders", { count: trip.riders })}
                </Text>
              </View>
              <View style={styles.amounts}>
                <Text style={[styles.tripNet, { color: colors.text }]}>{formatGnf(trip.netGnf)}</Text>
                <Text style={[styles.tripMeta, { color: colors.textSecondary }]}>
                  {t2("carpoolDriver.commissionShort", { amount: formatGnf(trip.commissionGnf) })}
                </Text>
              </View>
            </View>
          ))
        )}

        {balance.reliability && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("carpoolDriver.reliability")}</Text>
            <Text style={[styles.reliabilityValue, { color: colors.text }]}>
              {balance.reliability.score == null ? t2("carpoolDriver.reliabilityNew") : `${balance.reliability.score}%`}
            </Text>
            <Text style={[styles.balanceHint, { color: colors.textSecondary }]}>
              {balance.reliability.score == null
                ? t2("carpoolDriver.reliabilityNewHint")
                : t2("carpoolDriver.reliabilityHint")}
            </Text>
          </View>
        )}

        <Text style={[styles.sectionLabel, styles.section, { color: colors.textSecondary }]}>
          {t2("carpoolDriver.history")}
        </Text>
        {(balance.entries || []).length === 0 ? (
          <Text style={[styles.empty, { color: colors.textSecondary }]}>{t2("carpoolDriver.noHistory")}</Text>
        ) : (
          balance.entries.map((entry) => {
            const copy = ENTRY_COPY[entry.type] || ENTRY_COPY.adjustment;
            const color = toneColor(copy.tone);
            return (
              <View key={entry._id} style={[styles.entry, { borderBottomColor: colors.divider }]}>
                <Icon name={copy.icon} size={20} color={color} />
                <View style={styles.flex}>
                  <Text style={[styles.entryLabel, { color: colors.text }]}>{t2(copy.key)}</Text>
                  <Text style={[styles.tripMeta, { color: colors.textSecondary }]}>{formatDate(entry.createdAt)}</Text>
                </View>
                <Text style={[styles.entryAmount, { color }]}>
                  {entry.amountGnf > 0 ? "+" : "−"}
                  {formatAbs(entry.amountGnf)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const Line = ({ label, value, colors }) => (
  <View style={styles.line}>
    <Text style={[styles.lineLabel, { color: colors.textSecondary }]}>{label}</Text>
    <Text style={[styles.lineValue, { color: colors.text }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xxl },
  emptyCentered: { ...Typography.text.body, textAlign: "center" },
  retry: { borderRadius: layout.radius },
  body: { paddingHorizontal: layout.screenPaddingFlow },
  hero: { borderRadius: layout.radius, padding: space.xl, marginTop: space.md, marginBottom: layout.itemGap, alignItems: "center" },
  heroLabel: Typography.text.secondary,
  heroValue: { fontSize: 34, fontWeight: "700", marginVertical: space.xs },
  heroHint: Typography.text.caption,
  breakdown: { alignSelf: "stretch", borderTopWidth: StyleSheet.hairlineWidth, marginTop: space.lg, paddingTop: space.md, gap: space.sm },
  line: { flexDirection: "row", justifyContent: "space-between" },
  lineLabel: Typography.text.secondary,
  lineValue: { ...Typography.text.secondary, fontWeight: "600" },
  balanceBox: { flexDirection: "row", borderWidth: 1, borderRadius: layout.radius, padding: layout.cardPadding, marginBottom: layout.itemGap },
  balanceLabel: Typography.text.secondary,
  balanceValue: { fontSize: 22, fontWeight: "700", marginVertical: 2 },
  balanceHint: { ...Typography.text.caption, marginTop: 2 },
  howBox: { flexDirection: "row", gap: space.md, borderRadius: layout.radius, padding: space.md, marginBottom: layout.sectionGap },
  howText: { ...Typography.text.secondary, flex: 1 },
  section: { marginTop: layout.sectionGap },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  empty: { ...Typography.text.secondary, paddingVertical: space.sm },
  tripRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
  tripWhen: { ...Typography.text.bodySmall, fontWeight: "600" },
  tripMeta: { ...Typography.text.caption, marginTop: 2 },
  amounts: { alignItems: "flex-end" },
  tripNet: { ...Typography.text.bodySmall, fontWeight: "700" },
  reliabilityValue: { fontSize: 22, fontWeight: "700" },
  entry: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
  entryLabel: { ...Typography.text.bodySmall, fontWeight: "600" },
  entryAmount: { ...Typography.text.body, fontWeight: "700" },
});
