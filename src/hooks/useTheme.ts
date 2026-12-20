import { colors, type ColorScheme, type ThemeColors } from "@/theme";

const DEFAULT_COLOR_SCHEME: ColorScheme = "light";

export function useTheme(scheme: ColorScheme = DEFAULT_COLOR_SCHEME): {
  colorScheme: ColorScheme;
  colors: ThemeColors;
} {
  return {
    colorScheme: scheme,
    colors: colors[scheme],
  };
}
