// Corridor colours match the real map riders already know: red, blue, purple.
// They live in the theme (lighter in dark mode); anything unknown falls back to
// the primary colour so a missing code never renders an invisible swatch.
export const corridorColor = (code, colors) =>
  ({ red: colors.corridorRed, blue: colors.corridorBlue, purple: colors.corridorPurple })[code] || colors.primary;
