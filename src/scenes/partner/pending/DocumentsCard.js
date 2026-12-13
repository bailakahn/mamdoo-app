import React from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { usePartner } from "_hooks";
import useUpload from "_hooks/partner/useUpload";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space, layout } = Spacing;
const ORDER = ["profilePicture", "driverLicenseFront", "driverLicenseBack", "cabLicense"];

// "Vos documents" while the account is reviewed: each document with the team's
// decision. A refused (or asked-again) document shows the reason and a button to
// send a new one right here; sending clears the decision on the server.
export default function DocumentsCard({ documents, onChanged }) {
  const { colors } = useTheme();
  const partner = usePartner();
  const upload = useUpload();
  if (!documents) return null;

  const rows = ORDER.filter((key) => documents[key]).map((key) => ({ key, ...documents[key] }));
  const toFix = rows.filter((d) => d.review?.status === "rejected" || d.review?.status === "requested");

  const resend = (key) => {
    const send = async (result) => {
      await partner.actions.uploadDocument(key, result.uri);
      onChanged?.();
    };
    Alert.alert(t2("documentsStatus.resendTitle"), t2(`documentsStatus.${key}`), [
      { text: t2("documentsStatus.takePhoto"), onPress: () => upload.actions.takePhoto(send) },
      { text: t2("documentsStatus.pickPhoto"), onPress: () => upload.actions.pickImage(send) },
      { text: t2("documentsStatus.cancel"), style: "cancel" },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t2("documentsStatus.title")}</Text>
      {toFix.length > 0 && (
        <View style={[styles.banner, { backgroundColor: colors.dangerContainer }]}>
          <Icon name="error-outline" size={20} color={colors.onDangerContainer} />
          <Text style={[styles.bannerText, { color: colors.onDangerContainer }]}>
            {t2("documentsStatus.toFix", { count: toFix.length })}
          </Text>
        </View>
      )}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {rows.map((doc, index) => {
          const refused = doc.review?.status === "rejected" || doc.review?.status === "requested";
          const approved = doc.review?.status === "approved";
          const uploading = partner.uploadDocuments?.[doc.key]?.status === "uploading";
          const state = refused
            ? { icon: "error", color: colors.error, label: t2(doc.review.status === "requested" ? "documentsStatus.requested" : "documentsStatus.rejected") }
            : approved
            ? { icon: "verified", color: colors.successStrong, label: t2("documentsStatus.approved") }
            : doc.s3Key
            ? { icon: "hourglass-top", color: colors.textSecondary, label: t2("documentsStatus.inReview") }
            : { icon: "radio-button-unchecked", color: colors.textSecondary, label: t2("documentsStatus.missing") };
          return (
            <View key={doc.key} style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}>
              <Icon name={state.icon} size={22} color={state.color} />
              <View style={styles.rowText}>
                <Text style={[styles.label, { color: colors.text }]}>{t2(`documentsStatus.${doc.key}`)}</Text>
                <Text style={[styles.status, { color: state.color }]}>{state.label}</Text>
                {refused && !!doc.review.reason && (
                  <Text style={[styles.reason, { color: colors.text }]}>« {doc.review.reason} »</Text>
                )}
                {refused && (
                  <Button
                    mode="outlined"
                    compact
                    icon="camera-retake-outline"
                    onPress={() => resend(doc.key)}
                    disabled={uploading}
                    loading={uploading}
                    style={[styles.resend, { borderColor: colors.primary }]}
                  >
                    {t2("documentsStatus.resend")}
                  </Button>
                )}
              </View>
              {uploading && !refused && <ActivityIndicator color={colors.primary} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: layout.sectionGap },
  sectionLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: space.sm },
  banner: { flexDirection: "row", alignItems: "center", gap: space.sm, borderRadius: layout.radius, padding: space.md, marginBottom: layout.itemGap },
  bannerText: { ...Typography.text.secondary, flex: 1, fontWeight: "600" },
  card: {
    borderWidth: 1,
    borderRadius: layout.radius,
    paddingHorizontal: layout.cardPadding,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.md, paddingVertical: space.md },
  rowText: { flex: 1 },
  label: { ...Typography.text.bodySmall, fontWeight: "600" },
  status: { ...Typography.text.caption, fontWeight: "700", marginTop: 2 },
  reason: { ...Typography.text.secondary, marginTop: space.xs },
  resend: { alignSelf: "flex-start", marginTop: space.sm, borderRadius: layout.radius },
});
