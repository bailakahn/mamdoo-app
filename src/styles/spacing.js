import { scaleSize } from "./mixins";

export const SCALE_18 = scaleSize(18);
export const SCALE_16 = scaleSize(16);
export const SCALE_12 = scaleSize(12);
export const SCALE_8 = scaleSize(8);

// Spacing scale. Use these, not raw numbers, in new and changed screens.
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const layout = {
  screenPaddingFlow: 20,
  screenPaddingAuth: 24,
  sectionGap: 24,
  itemGap: 12,
  cardPadding: 16,
  minTapTarget: 44,
  footerGapKeyboardOpen: 20,
  footerGapKeyboardClosed: 16,
  footerMinBottom: 24,
  primaryButtonHeight: 56,
  radius: 14,
};
