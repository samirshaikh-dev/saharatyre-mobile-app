import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks";
import { radius, spacing, typography } from "@/theme";

export type StatusPillTone = "success" | "warning" | "primary" | "neutral";

interface StatusPillProps {
  label: string;
  tone?: StatusPillTone;
  showDot?: boolean;
}

export function StatusPill({
  label,
  tone = "neutral",
  showDot = false,
}: StatusPillProps) {
  const { colors } = useTheme();

  const palette = {
    success: {
      bg: "rgba(34, 112, 73, 0.14)",
      fg: colors.success,
    },
    warning: {
      bg: "rgba(184, 115, 30, 0.16)",
      fg: colors.warning,
    },
    primary: {
      bg: colors.accentSoft,
      fg: colors.primary,
    },
    neutral: {
      bg: colors.backgroundSubtle,
      fg: colors.textMuted,
    },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      {showDot ? (
        <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      ) : null}
      <Text style={[typography.caption, styles.label, { color: palette.fg }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontWeight: "700",
  },
});
