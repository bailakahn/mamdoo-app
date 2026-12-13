import React, { useEffect, useMemo } from "react";
import { View, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChoiceCard, StepHeader } from "_molecules";
import { useCarpool } from "_hooks";
import { t } from "_utils/lang";
import { corridorColor } from "_utils/corridorColor";


export default function PickCorridor({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const carpool = useCarpool();

  useEffect(() => {
    carpool.actions.loadCorridors();
  }, []);

  const onSelect = (corridor) => {
    carpool.actions.selectCorridor(corridor);
    navigation.navigate("CarpoolDirection");
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StepHeader
        step={1}
        totalSteps={4}
        title={t("carpool.pickCorridorTitle")}
        subtitle={t("carpool.pickCorridorSubtitle")}
        onBack={() => navigation.goBack()}
        onClose={() => navigation.navigate("CarpoolHome")}
      />

      {carpool.isLoading && !carpool.corridorsLoaded ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : carpool.corridors.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.empty}>{t("carpool.noCorridors")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.list,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}
        >
          {carpool.corridors.map((corridor) => (
            <ChoiceCard
              key={corridor._id}
              testID={`corridor-${corridor.code}`}
              accentColor={corridorColor(corridor.code, colors)}
              title={corridor.name}
              subtitle={t("carpool.stopsCount", { count: corridor.stops?.length || 0 })}
              onPress={() => onSelect(corridor)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  empty: { fontSize: 16, color: colors.textSecondary, textAlign: "center", lineHeight: 22 },
});
