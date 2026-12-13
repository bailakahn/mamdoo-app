import React from "react";
import { View, ScrollView, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { StepHeader } from "_molecules";
import { useWallet, useLiveStatus } from "_hooks";
import { t } from "_utils/lang";
import { formatGnf } from "_utils/carpoolPrice";

const ENTRY = {
  reward: { icon: "card-giftcard", key: "wallet.entryReward" },
  refund: { icon: "undo", key: "wallet.entryRefund" },
  spend: { icon: "directions-car", key: "wallet.entrySpend" },
  adjustment: { icon: "tune", key: "wallet.entryAdjustment" },
  expiry: { icon: "hourglass-bottom", key: "wallet.entryExpiry" },
};

const day = (iso) => new Date(iso).toISOString().slice(0, 10).split("-").reverse().join("/");

// The rider's Mamdoo credit: what they have, when the next part expires, and
// every movement, so a credit used on a booking is never a mystery.
export default function Wallet({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const wallet = useWallet();

  // Opening, return to the app, or a "crédit reçu" notification re-reads it;
  // pull to check now.
  const live = useLiveStatus(() => wallet.actions.load(), { poll: false });

  const data = wallet.wallet;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={["top"]}>
      <StepHeader title={t("wallet.title")} onBack={() => navigation.goBack()} />
      {!data ? (
        <View style={styles.center}>
          {wallet.isLoading ? <ActivityIndicator size="large" color={colors.primary} /> : <Text>{t("wallet.error")}</Text>}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
          refreshControl={<RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          <View style={[styles.balanceCard, { backgroundColor: colors.primary + "14" }]}>
            <Text style={[styles.balanceLabel, { color: colors.placeholder }]}>{t("wallet.balance")}</Text>
            <Text style={[styles.balance, { color: colors.text }]}>{formatGnf(data.balanceGnf)}</Text>
            {data.nextExpiry && (
              <Text style={[styles.expiry, { color: colors.placeholder }]}>
                {t("wallet.nextExpiry", { amount: formatGnf(data.nextExpiry.amountGnf), date: day(data.nextExpiry.expiresAt) })}
              </Text>
            )}
          </View>
          <Text style={[styles.how, { color: colors.text }]}>{t("wallet.how")}</Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t("wallet.history")}</Text>
          {data.entries.length === 0 ? (
            <Text style={[styles.empty, { color: colors.placeholder }]}>{t("wallet.empty")}</Text>
          ) : (
            data.entries.map((entry) => {
              const copy = ENTRY[entry.type] || ENTRY.adjustment;
              const positive = entry.amountGnf > 0;
              return (
                <View key={entry._id} style={[styles.entry, { borderColor: colors.border }]}>
                  <Icon name={copy.icon} size={22} color={positive ? "#1F6F43" : colors.placeholder} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryTitle, { color: colors.text }]}>{t(copy.key)}</Text>
                    <Text style={[styles.entryDate, { color: colors.placeholder }]}>
                      {day(entry.createdAt)}
                      {entry.note && entry.type !== "spend" && entry.type !== "refund" ? ` · ${entry.note}` : ""}
                    </Text>
                  </View>
                  <Text style={[styles.amount, { color: positive ? "#1F6F43" : colors.text }]}>
                    {positive ? "+" : "−"}
                    {formatGnf(Math.abs(entry.amountGnf))}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 20, paddingTop: 8 },
  balanceCard: { borderRadius: 16, padding: 20, alignItems: "center" },
  balanceLabel: { fontSize: 13, textTransform: "uppercase", letterSpacing: 1 },
  balance: { fontSize: 34, fontWeight: "800", marginTop: 6 },
  expiry: { fontSize: 13, marginTop: 8, textAlign: "center" },
  how: { fontSize: 15, lineHeight: 22, marginTop: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginTop: 28, marginBottom: 8 },
  empty: { fontSize: 15 },
  entry: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  entryTitle: { fontSize: 15, fontWeight: "600" },
  entryDate: { fontSize: 13, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "700" },
});
