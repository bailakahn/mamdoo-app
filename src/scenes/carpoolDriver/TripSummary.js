import React from "react";
import { View, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { FormScreen, footerButtonProps } from "_organisms";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import { formatGnf } from "_utils/carpoolPrice";

const { space, layout } = Spacing;

const Line = ({ label, value, colors, emphasis }) => (
  <View style={styles.line}>
    <Text style={[styles.lineLabel, { color: colors.textSecondary }]}>{label}</Text>
    <Text style={[styles.lineValue, { color: colors.text }, emphasis && styles.emphasis]}>{value}</Text>
  </View>
);

// Shown right after a trip closes. States what the driver earned and now owes
// from that trip specifically, while it is still fresh in their mind.
export default function CarpoolTripSummary({ navigation, route }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const summary = route.params?.summary || {};
  const commission = summary.commission || {};
  const goHome = () => navigation.navigate("HomeTab", { screen: "CarpoolDriverHome" });
  const canRate = summary.ridersCarried > 0;

  return (
    <FormScreen
      header={<View style={{ height: insets.top }} />}
      footer={
        canRate ? (
          <>
            {/* Offered while the trip is still fresh, but never forced. */}
            <Button {...footerButtonProps} icon="star" onPress={() => navigation.navigate("CarpoolRateRiders")}>
              {t2("carpoolDriver.ratePassengers")}
            </Button>
            <Button mode="text" onPress={goHome} style={styles.secondary}>
              {t2("carpoolDriver.done")}
            </Button>
          </>
        ) : (
          <Button {...footerButtonProps} onPress={goHome}>
            {t2("carpoolDriver.done")}
          </Button>
        )
      }
      contentStyle={styles.content}
    >
      <View style={styles.iconWrap}>
        <Icon name="check-circle" size={64} color={colors.successStrong} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{t2("carpoolDriver.summaryTitle")}</Text>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Line colors={colors} label={t2("carpoolDriver.summaryCarried")} value={String(summary.ridersCarried ?? 0)} />
        {summary.noShows > 0 && (
          <Line colors={colors} label={t2("carpoolDriver.summaryNoShows")} value={String(summary.noShows)} />
        )}
        <Line colors={colors} label={t2("carpoolDriver.summaryCash")} value={formatGnf(summary.cashCollectedGnf)} />
        {summary.creditUsedGnf > 0 && (
          <Line colors={colors} label={t2("carpoolDriver.summaryCredit")} value={formatGnf(summary.creditUsedGnf)} />
        )}
        <Line colors={colors} emphasis label={t2("carpoolDriver.summaryCommission")} value={formatGnf(commission.totalGnf)} />
        <Line colors={colors} emphasis label={t2("carpoolDriver.summaryBalance")} value={formatGnf(commission.balanceGnf)} />
      </View>

      {/* Delay the driver is NOT answerable for is stated explicitly, so a no-show
          at a stop never quietly reads as their own lateness. */}
      {summary.driverAttributableDelayMinutes === 0 && summary.noShows > 0 && (
        <View style={[styles.noteBox, { backgroundColor: colors.successContainer }]}>
          <Icon name="verified" size={20} color={colors.onSuccessContainer} />
          <Text style={[styles.noteText, { color: colors.onSuccessContainer }]}>
            {t2("carpoolDriver.summaryNotYourFault")}
          </Text>
        </View>
      )}

      {commission.publicationBlocked && (
        <View style={[styles.noteBox, { backgroundColor: colors.dangerContainer }]}>
          <Icon name="warning" size={20} color={colors.onDangerContainer} />
          <Text style={[styles.noteText, { color: colors.onDangerContainer }]}>{t2("carpoolDriver.blockedHint")}</Text>
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xxl },
  iconWrap: { alignItems: "center", marginBottom: space.lg },
  title: { ...Typography.text.screenTitle, textAlign: "center", marginBottom: layout.sectionGap },
  card: { borderWidth: 1, borderRadius: layout.radius, padding: space.lg },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: space.sm },
  lineLabel: Typography.text.bodySmall,
  lineValue: Typography.text.body,
  emphasis: { fontWeight: "700" },
  noteBox: { flexDirection: "row", gap: space.md, borderRadius: layout.radius, padding: space.md, marginTop: space.lg },
  noteText: { ...Typography.text.secondary, flex: 1 },
  secondary: { marginTop: space.xs },
});
