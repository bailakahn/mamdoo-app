import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { footerButtonProps } from "./FormScreen";
import { Spacing, Typography } from "_styles";

const { space, layout } = Spacing;

// The moment a decision someone waited for arrives (access opened, account
// approved). Shown once, instead of silently swapping screens. A full-screen
// state, so centred on purpose; the one action sits in the footer.
export default function GoodNews({ title, body, action, onContinue, testID = "good-news" }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]} testID={testID}>
      <View style={styles.center}>
        <Animated.View style={[styles.badge, { backgroundColor: colors.successContainer, opacity, transform: [{ scale }] }]}>
          <Icon name="check" size={56} color={colors.onSuccessContainer} />
        </Animated.View>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {!!body && <Text style={[styles.body, { color: colors.textSecondary }]}>{body}</Text>}
      </View>
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom + layout.footerGapKeyboardClosed, layout.footerMinBottom) },
        ]}
      >
        <Button {...footerButtonProps} onPress={onContinue} testID={`${testID}-continue`}>
          {action}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: layout.screenPaddingFlow },
  badge: { width: 112, height: 112, borderRadius: 56, alignItems: "center", justifyContent: "center" },
  title: { ...Typography.text.screenTitle, textAlign: "center", marginTop: layout.sectionGap },
  body: { ...Typography.text.bodySmall, textAlign: "center", marginTop: space.sm },
  footer: { paddingHorizontal: layout.screenPaddingFlow, paddingTop: space.md },
});
