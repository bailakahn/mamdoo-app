import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Image, Alert, RefreshControl } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useLiveStatus } from "_hooks";
import { useCarpool } from "_hooks/carpoolDriver";
import useUpload from "_hooks/partner/useUpload";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space, layout } = Spacing;

// The documents Mamdoo checks before a driver can publish trips. Each row shows
// what was uploaded (a thumbnail), so the driver can see it is the right paper,
// and can be replaced. Photo or gallery: papers are often already photographed.
export default function CarpoolDocuments({ navigation, route }) {
  const { colors } = useTheme();
  const carpool = useCarpool();
  const upload = useUpload();
  const carId = route.params?.carId;
  const [uploadingKey, setUploadingKey] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const waiting = !carpool.profile?.onboarding?.verified && !!carpool.profile?.onboarding?.hasRequiredDocuments;
  // While the team reviews, the status turns "Vérifié" on its own (opening,
  // return to the app, notification, every 30 s); pull to check now.
  const live = useLiveStatus(() => Promise.all([carpool.actions.loadDocuments(carId), carpool.actions.loadProfile()]), {
    poll: waiting,
  });

  const send = async (entry, uri) => {
    setUploadingKey(entry.key);
    await carpool.actions.uploadDocument(entry.key, uri, entry.scope === "car" ? carId : undefined);
    setUploadingKey(null);
  };

  const onUpload = (entry) =>
    Alert.alert(entry.labelFr, t2("carpoolDriver.documentSourceHint"), [
      { text: t2("carpoolDriver.documentCamera"), onPress: () => upload.actions.takePhoto(({ uri }) => send(entry, uri)) },
      { text: t2("carpoolDriver.documentGallery"), onPress: () => upload.actions.pickImage(({ uri }) => send(entry, uri)) },
      { text: t2("carpoolDriver.leaveStay"), style: "cancel" },
    ]);

  const onSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    const result = await carpool.actions.submitDocuments(carId);
    setSubmitting(false);
    if (result) {
      await carpool.actions.loadProfile();
      navigation.goBack();
    }
  };

  // A document the team refused or asked again counts as missing until a new
  // file is sent (sending one clears the decision on the server).
  const needsNew = (d) => d.review?.status === "rejected" || d.review?.status === "requested";
  const toFix = carpool.documents.filter(needsNew).length;
  const required = carpool.documents.filter((d) => d.required);
  const missing = required.filter((d) => !d.uploaded || needsNew(d)).length;
  const allRequiredDone = required.length > 0 && missing === 0;
  const verified = !!carpool.profile?.onboarding?.verified;
  const inReview = !verified && !!carpool.profile?.onboarding?.hasRequiredDocuments;

  return (
    <FormScreen
      refreshControl={<RefreshControl refreshing={live.refreshing} onRefresh={live.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      header={
        <StepHeader
          title={t2("carpoolDriver.documentsTitle")}
          subtitle={t2("carpoolDriver.documentsSubtitle")}
          onBack={() => navigation.goBack()}
          onClose={() => navigation.popToTop()}
        />
      }
      footer={
        <>
          {!allRequiredDone && required.length > 0 && (
            <Text style={[styles.footerNote, { color: colors.textSecondary }]}>
              {t2("carpoolDriver.documentsMissing", { count: missing })}
            </Text>
          )}
          <Button
            {...footerButtonProps}
            icon="send"
            onPress={onSubmit}
            disabled={!allRequiredDone || submitting || !!uploadingKey}
            loading={submitting}
          >
            {t2("carpoolDriver.submitDocuments")}
          </Button>
        </>
      }
    >
      {toFix > 0 && (
        <View style={[styles.status, { backgroundColor: colors.dangerContainer }]}>
          <Icon name="error-outline" size={20} color={colors.onDangerContainer} />
          <Text style={[styles.statusText, { color: colors.onDangerContainer }]}>
            {t2("carpoolDriver.documentsToFix", { count: toFix })}
          </Text>
        </View>
      )}

      {toFix === 0 && (verified || inReview) && (
        <View
          style={[styles.status, { backgroundColor: verified ? colors.successContainer : colors.warningContainer }]}
        >
          <Icon
            name={verified ? "verified" : "hourglass-top"}
            size={20}
            color={verified ? colors.onSuccessContainer : colors.onWarningContainer}
          />
          <Text style={[styles.statusText, { color: verified ? colors.onSuccessContainer : colors.onWarningContainer }]}>
            {verified ? t2("carpoolDriver.documentsVerified") : t2("carpoolDriver.documentsInReview")}
          </Text>
        </View>
      )}

      {carpool.documents.map((entry) => {
        const busy = uploadingKey === entry.key;
        const disabled = entry.scope === "car" && !carId;
        const refused = needsNew(entry);
        const approved = entry.review?.status === "approved";
        const borderColor = refused ? colors.error : entry.uploaded ? colors.primary : colors.inputBorder;

        return (
          <TouchableOpacity
            key={entry.key}
            onPress={() => !busy && !disabled && onUpload(entry)}
            disabled={disabled || busy}
            activeOpacity={0.7}
            accessibilityRole="button"
            style={[
              styles.row,
              {
                borderColor,
                backgroundColor: colors.surface,
                opacity: disabled ? 0.5 : 1,
              },
            ]}
          >
            {entry.previewUrl ? (
              <Image source={{ uri: entry.previewUrl }} style={[styles.thumb, { backgroundColor: colors.overlap }]} />
            ) : (
              <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: colors.overlap }]}>
                <Icon name="photo-camera" size={22} color={colors.placeholder} />
              </View>
            )}
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {entry.labelFr}
                {!entry.required && <Text style={{ color: colors.textSecondary }}> · {t2("carpoolDriver.optional")}</Text>}
              </Text>
              {refused ? (
                <>
                  <Text style={[styles.rowStatus, { color: colors.error }]}>
                    {t2(entry.review.status === "requested" ? "carpoolDriver.documentRequested" : "carpoolDriver.documentRejected")}
                  </Text>
                  {!!entry.review.reason && (
                    <Text style={[styles.rowReason, { color: colors.text }]}>« {entry.review.reason} »</Text>
                  )}
                  <Text style={[styles.rowHint, { color: colors.error }]}>{t2("carpoolDriver.documentSendNew")}</Text>
                </>
              ) : (
                <Text style={[styles.rowHint, { color: approved ? colors.successStrong : entry.uploaded ? colors.primary : colors.textSecondary }]}>
                  {disabled
                    ? t2("carpoolDriver.addCarFirst")
                    : approved
                    ? t2("carpoolDriver.documentApproved")
                    : entry.uploaded
                    ? t2("carpoolDriver.documentReplace")
                    : t2("carpoolDriver.documentAdd")}
                </Text>
              )}
            </View>
            {busy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Icon
                name={refused ? "error" : approved ? "verified" : entry.uploaded ? "check-circle" : "chevron-right"}
                size={24}
                color={refused ? colors.error : approved ? colors.successStrong : entry.uploaded ? colors.primary : colors.placeholder}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: "row", alignItems: "center", gap: space.sm, borderRadius: layout.radius, padding: space.md, marginBottom: layout.itemGap },
  statusText: { ...Typography.text.secondary, flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1.5,
    borderRadius: layout.radius,
    minHeight: 72,
    padding: space.md,
    marginBottom: layout.itemGap,
  },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  thumbEmpty: { alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowLabel: { ...Typography.text.bodySmall, fontWeight: "600" },
  rowHint: { ...Typography.text.caption, marginTop: 2 },
  rowStatus: { ...Typography.text.caption, fontWeight: "700", marginTop: 2 },
  rowReason: { ...Typography.text.secondary, marginTop: 2 },
  footerNote: { ...Typography.text.caption, textAlign: "center", marginBottom: space.sm },
});
