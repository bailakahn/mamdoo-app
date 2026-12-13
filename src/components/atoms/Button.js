import React from "react";
import { StyleSheet } from "react-native";
import { Button as PaperButton } from "react-native-paper";

// Flattened so callers can pass a style array (`style={[a, b]}`): spreading an
// array into an object used to drop every style in it silently.
export default function Button({ disabled, style, ...props }) {
  return <PaperButton disabled={disabled} style={StyleSheet.flatten(style)} {...props} />;
}
