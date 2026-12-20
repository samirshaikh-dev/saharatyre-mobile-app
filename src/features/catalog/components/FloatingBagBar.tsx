import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { radius, spacing, tabularNums, touchTarget, typography } from "@/theme";
import { triggerLightHaptic } from "@/utils/haptics";
import { formatINR, type InquiryTotals } from "@/utils/whatsapp";

interface FloatingBagBarProps {
  totals: InquiryTotals;
  onPressReview: () => void;
  /** Set false when docked directly above a bottom tab bar that already handles safe-area insets. */
  withSafeAreaBottom?: boolean;
}

export function FloatingBagBar({
  totals,
  onPressReview,
  withSafeAreaBottom = true,
}: FloatingBagBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (totals.totalTyres === 0) return null;

  const tyreCountLabel = `${totals.totalTyres} ${
    totals.totalTyres === 1 ? "tyre" : "tyres"
  }`;

  const summaryDetail =
    totals.totalSavings > 0
      ? `Save ${formatINR(totals.totalSavings)}`
      : totals.estimatedTotal > 0
        ? `${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
        : "Quote on WhatsApp";

  const handlePress = () => {
    triggerLightHaptic();
    onPressReview();
  };

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: colors.surfaceScrim,
          borderTopColor: colors.border,
          shadowColor: colors.neumorphicShadow,
          paddingBottom: withSafeAreaBottom
            ? Math.max(insets.bottom, spacing.sm + 4)
            : spacing.sm + 2,
        },
      ]}
    >
      <View style={styles.barRow}>
        <View style={styles.summaryCol}>
          <View style={styles.headlineRow}>
            <Text
              style={[
                typography.bodyMedium,
                tabularNums,
                styles.countText,
                { color: colors.text },
              ]}
            >
              {tyreCountLabel}
            </Text>
            <Text
              style={[
                typography.bodyMedium,
                { color: colors.textMuted },
              ]}
            >
              ·
            </Text>
            <Text
              style={[
                typography.bodyMedium,
                tabularNums,
                styles.detailText,
                {
                  color:
                    totals.totalSavings > 0
                      ? colors.warningText
                      : colors.textSecondary,
                },
              ]}
            >
              {summaryDetail}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={`View bag, ${tyreCountLabel}`}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: pressed
                ? colors.primaryPressed
                : colors.primary,
            },
          ]}
        >
          <Text
            style={[
              typography.bodyMedium,
              styles.ctaLabel,
              { color: colors.onPrimary },
            ]}
          >
            View bag
          </Text>
          <AppIcon name="arrow-right" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingTop: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm + 4,
  },
  summaryCol: {
    flex: 1,
    justifyContent: "center",
  },
  headlineRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  countText: {
    fontWeight: "700",
  },
  detailText: {
    fontWeight: "700",
  },
  cta: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ctaLabel: {
    fontWeight: "700",
    fontSize: 15,
  },
});
