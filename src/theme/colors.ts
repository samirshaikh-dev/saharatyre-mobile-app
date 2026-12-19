export const colors = {
  light: {
    background: "#FAF7F2",
    backgroundSubtle: "#F3EDE4",
    surface: "#FFFDF9",
    glassSurface: "rgba(255, 252, 247, 0.72)",
    glassBorder: "rgba(255, 255, 255, 0.65)",
    border: "rgba(42, 33, 27, 0.08)",
    text: "#1C1714",
    textMuted: "#6E6259",
    primary: "#C86D3B",
    primaryPressed: "#AE5A2D",
    onPrimary: "#FFFDF9",
    accentSoft: "rgba(200, 109, 59, 0.12)",
    success: "#2F7D57",
    warning: "#C4842D",
    danger: "#C94A4A",
  },
  dark: {
    background: "#12100E",
    backgroundSubtle: "#1A1714",
    surface: "#211D19",
    glassSurface: "rgba(36, 31, 27, 0.68)",
    glassBorder: "rgba(255, 245, 235, 0.12)",
    border: "rgba(255, 245, 235, 0.09)",
    text: "#F5EFE8",
    textMuted: "#A69B91",
    primary: "#E08652",
    primaryPressed: "#CC7442",
    onPrimary: "#1A1410",
    accentSoft: "rgba(224, 134, 82, 0.16)",
    success: "#4CA97A",
    warning: "#E0A44B",
    danger: "#E56B6B",
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ThemeColors = (typeof colors)[ColorScheme];
