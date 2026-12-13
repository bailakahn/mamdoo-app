import React, { useState } from "react";
import { View, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { useApp, usePartner, useLiveStatus } from "_hooks";
import { LiveStatusNote } from "_molecules";
import { GoodNews } from "_organisms";
import DocumentsCard from "./DocumentsCard";
import { t2 } from "_utils/lang";
import { confirmLogout } from "_utils/confirmLogout";
import { Spacing } from "_styles";

const PENDING_STEPS = ["pendingStepOne", "pendingStepTwo", "pendingStepThree"];

export default function Pending() {
  const { colors } = useTheme();
  const app = useApp();
  const partner = usePartner();
  const insets = useSafeAreaInsets();
  const [approved, setApproved] = useState(null);
  const [documents, setDocuments] = useState(null);
  const loadDocuments = () => partner.actions.loadDocumentReviews().then((docs) => docs && setDocuments(docs));

  // Watches for the team's decision. Approval is announced first (GoodNews);
  // the account is stored on "Commencer", which takes the root to the home.
  // pending <-> suspended changes are applied straight away.
  const live = useLiveStatus(async () => {
    loadDocuments();
    const data = await partner.actions.peekAccount();
    if (!data?.status || data.status === partner.partner?.status) return;
    if (["pending", "suspended", "new"].includes(data.status)) return partner.actions.applyAccount(data);
    setApproved(data);
  }, { enabled: !approved });

  if (approved) {
    return (
      <GoodNews
        title={t2("pending.approvedTitle")}
        body={t2("pending.approvedBody")}
        action={t2("pending.approvedAction")}
        onContinue={() => partner.actions.applyAccount(approved)}
      />
    );
  }

  const isSuspended = partner.partner?.status === "suspended";
  const ns = isSuspended ? "suspended" : "pending";
  const iconName = isSuspended ? "block" : "schedule";
  const iconColor = isSuspended ? colors.error : colors.primary;
  const iconBg = isSuspended ? colors.error + "18" : colors.primary + "18";

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >

        <View style={styles.heroWrap}>
          <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
            <Icon name={iconName} size={48} color={iconColor} />
          </View>
          <View style={[styles.badge, { backgroundColor: iconBg }]}>
            <View style={[styles.badgeDot, { backgroundColor: iconColor }]} />
            <Text style={[styles.badgeText, { color: iconColor }]}>{t2(`${ns}.badge`)}</Text>
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{t2(`${ns}.title`)}</Text>
        <Text style={styles.description}>{t2(`${ns}.description`)}</Text>

        {!isSuspended && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>{t2("pending.nextStepsTitle")}</Text>
            {PENDING_STEPS.map((key, i) => (
              <View key={key} style={[styles.step, { borderColor: "#E5E7EB" }]}>
                <View style={[styles.stepNum, { backgroundColor: colors.primary + "18" }]}>
                  <Text style={[styles.stepNumText, { color: colors.primary }]}>{i + 1}</Text>
                </View>
                <Text style={[styles.stepText, { color: colors.text }]}>{t2(`pending.${key}`)}</Text>
              </View>
            ))}
          </>
        )}

        {!isSuspended && <DocumentsCard documents={documents} onChanged={loadDocuments} />}

        <LiveStatusNote
          checkedAt={live.checkedAt}
          style={styles.note}
          labels={{
            justNow: t2("liveStatus.justNow"),
            minutesAgo: (count) => t2("liveStatus.minutesAgo", { count }),
            pull: t2("liveStatus.pull"),
          }}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
        <Button
          mode="contained"
          onPress={() => app.actions.call()}
          style={[styles.btn, isSuspended && { backgroundColor: colors.error }]}
          contentStyle={styles.btnContent}
        >
          {t2(`${ns}.contactUs`)}
        </Button>
        <Button
          mode="outlined"
          onPress={() => confirmLogout(t2, partner.actions.logout)}
          style={[styles.logoutBtn, { borderColor: colors.error + "50" }]}
          contentStyle={styles.btnContent}
          textColor={colors.error}
        >
          {t2("upload.logout")}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: Spacing.layout.sectionGap },
  screen: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingTop: 40, paddingBottom: 16 },

  heroWrap: { alignItems: "center", marginBottom: 32, gap: 16 },
  iconCircle: { width: 100, height: 100, borderRadius: 50, justifyContent: "center", alignItems: "center" },

  badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  badgeDot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontSize: 13, fontWeight: "600" },

  title: { fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 12 },
  description: { fontSize: 15, color: "#9CA3AF", textAlign: "center", lineHeight: 22, marginBottom: 32 },

  sectionLabel: { fontSize: 14, fontWeight: "600", marginBottom: 14, letterSpacing: 0.2 },

  step: { flexDirection: "row", alignItems: "flex-start", gap: 14, borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 12 },
  stepNum: { width: 30, height: 30, borderRadius: 15, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  stepNumText: { fontSize: 13, fontWeight: "700" },
  stepText: { fontSize: 14, lineHeight: 20, flex: 1, paddingTop: 5 },

  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 12 },
  btn: { borderRadius: 14 },
  logoutBtn: { borderRadius: 14 },
  btnContent: { height: 56 },
});
