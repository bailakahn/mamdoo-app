import { scaleFont } from "./mixins";

// FONT FAMILY
export const FONT_FAMILY_REGULAR = "OpenSans-Regular";
export const FONT_FAMILY_BOLD = "OpenSans-Bold";

// FONT WEIGHT
export const FONT_WEIGHT_REGULAR = "400";
export const FONT_WEIGHT_BOLD = "700";

// FONT SIZE
export const FONT_SIZE_16 = scaleFont(16);
export const FONT_SIZE_14 = scaleFont(14);
export const FONT_SIZE_12 = scaleFont(12);

// LINE HEIGHT
export const LINE_HEIGHT_24 = scaleFont(24);
export const LINE_HEIGHT_20 = scaleFont(20);
export const LINE_HEIGHT_16 = scaleFont(16);

// FONT STYLE
export const FONT_REGULAR = {
    fontFamily: FONT_FAMILY_REGULAR,
    fontWeight: FONT_WEIGHT_REGULAR
};

export const FONT_BOLD = {
    fontFamily: FONT_FAMILY_BOLD,
    fontWeight: FONT_WEIGHT_BOLD
};

// Type scale. Raw sizes on purpose: React Native already applies the user's
// font scale to Text, so scaleFont() here would scale twice.
export const text = {
  screenTitle: { fontSize: 24, fontWeight: "700", lineHeight: 30 },
  sectionTitle: { fontSize: 17, fontWeight: "600", lineHeight: 22 },
  body: { fontSize: 16, lineHeight: 22 },
  bodySmall: { fontSize: 15, lineHeight: 21 },
  secondary: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 13, lineHeight: 18 },
  min: { fontSize: 12, lineHeight: 16 },
};
