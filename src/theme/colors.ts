export const colors = {
  light: {
    background: "#FFFFFF",
    surface: "#F8F9FA",
    text: "#11181C",
    textMuted: "#687076",
    border: "#E6E8EB",
    primary: "#208AEF",
    onPrimary: "#FFFFFF",
    danger: "#E5484D",
  },
  dark: {
    background: "#151718",
    surface: "#1E2022",
    text: "#ECEDEE",
    textMuted: "#9BA1A6",
    border: "#2B2F31",
    primary: "#3B9EFF",
    onPrimary: "#FFFFFF",
    danger: "#FF6369",
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ThemeColors = (typeof colors)[ColorScheme];
