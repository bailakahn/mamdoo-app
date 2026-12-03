import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { Button } from "_atoms";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";

const { space, layout } = Spacing;
const ICON = 40;
const HIDDEN_OFFSET = -240;

// A newer version is recommended but this one still works: a card over the top of
// the screen, at most once a day, that the user can put off.
export default function UpdateBanner({ visible, updating = false, onUpdate, onLater }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const slideY = useRef(new Animated.Value(HIDDEN_OFFSET)).current;

  useEffect(() => {
    if (!visible) return;
    Animated.spring(slideY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, { top: insets.top + space.sm, transform: [{ translateY: slideY }] }]}
    >
      <View
        accessibilityRole="alert"
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={styles.top}>
          <View style={[styles.icon, { backgroundColor: colors.primary + "18" }]}>
            <Icon name="cellphone-arrow-down" size={22} color={colors.primary} />
          </View>
          <View style={styles.text}>
            <Text style={[styles.title, { color: colors.text }]}>{t2("appUpdate.softTitle")}</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{t2("appUpdate.softBody")}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <Button mode="outlined" onPress={onLater} disabled={updating} style={styles.action}>
            {t2("appUpdate.later")}
          </Button>
          <Button mode="contained" onPress={onUpdate} loading={updating} disabled={updating} style={styles.action}>
            {t2("appUpdate.button")}
          </Button>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: layout.screenPaddingFlow, right: layout.screenPaddingFlow, zIndex: 50 },
  card: {
    borderRadius: layout.radius,
    borderWidth: StyleSheet.hairlineWidth,
    padding: layout.cardPadding,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  top: { flexDirection: "row", alignItems: "center" },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: layout.itemGap,
  },
  text: { flex: 1 },
  title: Typography.text.sectionTitle,
  body: { ...Typography.text.secondary, marginTop: space.xs / 2 },
  actions: { flexDirection: "row", marginTop: layout.itemGap, gap: space.sm },
  action: { flex: 1, borderRadius: layout.radius },
});
