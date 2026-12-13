import React, { forwardRef } from "react";
import { View, StyleSheet } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Spacing, Typography } from "_styles";

const { layout, space } = Spacing;

// One labelled input with an optional hint and error under it. Same corner
// radius as PhoneInput and the main buttons so a form reads as one piece.
const FormField = forwardRef(function FormField({ hint, error, style, ...inputProps }, ref) {
  const { colors } = useTheme();

  return (
    <View style={[styles.wrap, style]}>
      <TextInput
        ref={ref}
        mode="outlined"
        outlineStyle={{ borderRadius: layout.radius }}
        outlineColor={colors.inputBorder}
        activeOutlineColor={colors.primary}
        error={!!error}
        {...inputProps}
      />
      {!!error && <Text style={[styles.below, { color: colors.error }]}>{error}</Text>}
      {!error && !!hint && <Text style={[styles.below, { color: colors.textSecondary }]}>{hint}</Text>}
    </View>
  );
});

export default FormField;

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  below: { ...Typography.text.caption, marginTop: space.xs, marginLeft: space.xs },
});
