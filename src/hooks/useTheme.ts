import { useColorScheme as useRNColorScheme } from "react-native";

import { colors, type ColorScheme, type ThemeColors } from "@/theme";

export function useTheme(): { colorScheme: ColorScheme; colors: ThemeColors } {
  const scheme: ColorScheme = useRNColorScheme() === "dark" ? "dark" : "light";
  return {
    colorScheme: scheme,
    colors: colors[scheme],
  };
}
