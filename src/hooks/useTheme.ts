import { colors, type ColorScheme, type ThemeColors } from "@/theme";

/**
 * SaharaTyre customer app is light-theme only so bright sunlight legibility
 * stays consistent regardless of OS dark-mode settings.
 */
export function useTheme(): {
  colorScheme: ColorScheme;
  colors: ThemeColors;
} {
  return {
    colorScheme: "light",
    colors: colors.light,
  };
}
