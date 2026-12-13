import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader } from "_molecules";
import { FormScreen, footerButtonProps } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { useApp } from "_hooks";
import { t2 } from "_utils/lang";

const Point = ({ icon, text, colors }) => (
  <View style={styles.point}>
    <Icon name={icon} size={22} color={colors.primary} />
    <Text style={[styles.pointText, { color: colors.text }]}>{text}</Text>
  </View>
);

// Joining covoiturage. Says plainly what the driver is agreeing to before they
// agree to it — cost-sharing rather than earning, a fixed price they do not set,
// and a commission they will owe and settle separately.
export default function CarpoolEnroll({ navigation }) {
  const pricingEnabled = useApp().settings?.carpoolDriverPricingEnabled === true;
  const { colors } = useTheme();
  const carpool = useCarpool();
  const [busy, setBusy] = useState(false);

  const onJoin = async () => {
    setBusy(true);
    const result = await carpool.actions.enroll();
    setBusy(false);
    if (result?.success) navigation.replace("CarpoolCar");
  };

  return (
    <FormScreen
      header={
        <StepHeader
          title={t2("carpoolDriver.enrollTitle")}
          subtitle={t2("carpoolDriver.enrollSubtitle")}
          onBack={() => navigation.goBack()}
          onClose={() => navigation.popToTop()}
        />
      }
      footer={
        <Button {...footerButtonProps} icon="check" loading={busy} disabled={busy} onPress={onJoin}>
          {t2("carpoolDriver.enrollConfirm")}
        </Button>
      }
    >
      <Point icon="groups" text={t2("carpoolDriver.enrollPoint1")} colors={colors} />
      <Point icon="price-check" text={t2(pricingEnabled ? "carpoolDriver.enrollPoint2" : "carpoolDriver.enrollPoint2Fixed")} colors={colors} />
      <Point icon="payments" text={t2("carpoolDriver.enrollPoint3")} colors={colors} />
      <Point icon="event-available" text={t2("carpoolDriver.enrollPoint4")} colors={colors} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 20 },
  pointText: { flex: 1, fontSize: 16, lineHeight: 23 },
});
