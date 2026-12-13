import React, { useEffect, useState } from "react";
import { View, ScrollView, KeyboardAvoidingView, Keyboard, Platform, StyleSheet } from "react-native";
import { useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Spacing } from "_styles";

const { layout } = Spacing;

// The one layout for a screen with a main action: header at the top, content
// that scrolls, and the main button fixed at the bottom. Keyboard closed, the
// button sits above the home indicator; keyboard open, just above the keyboard.
// Same mechanics as client/auth/login, which is the reference on both platforms.
//
// header: usually a <StepHeader /> (it handles the top safe area itself).
// footer: the main button, plus at most a secondary link under it.
export default function FormScreen({
  header,
  footer,
  children,
  scroll = true,
  contentStyle,
  paddingHorizontal = layout.screenPaddingFlow,
  refreshControl,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const footerPaddingBottom = keyboardVisible
    ? layout.footerGapKeyboardOpen
    : Math.max(insets.bottom + layout.footerGapKeyboardClosed, layout.footerMinBottom);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {header}
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        {scroll ? (
          <ScrollView
            style={styles.screen}
            contentContainerStyle={[styles.content, { paddingHorizontal }, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.screen, { paddingHorizontal }, contentStyle]}>{children}</View>
        )}
        {!!footer && (
          <View style={[styles.footer, { paddingHorizontal, paddingBottom: footerPaddingBottom }]}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

// Content for the footer's main button, so every screen's button has the same size.
export const footerButtonProps = {
  mode: "contained",
  style: { borderRadius: layout.radius },
  contentStyle: { height: layout.primaryButtonHeight },
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: Spacing.space.xxl },
  footer: { paddingTop: Spacing.space.md },
});
