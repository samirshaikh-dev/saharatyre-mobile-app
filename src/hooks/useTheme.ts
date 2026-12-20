import { useColorScheme } from "react-native";

import { colors, type ColorScheme, type ThemeColors } from "@/theme";

export function useTheme(overrideScheme?: ColorScheme): {
  colorScheme: ColorScheme;
  colors: ThemeColors;
} {
  const systemScheme = useColorScheme();
  const colorScheme: ColorScheme =
    overrideScheme ?? (systemScheme === "dark" ? "dark" : "light");

  return {
    colorScheme,
    colors: colors[colorScheme],
  };
}
