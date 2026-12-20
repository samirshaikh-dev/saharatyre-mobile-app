import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { FREE_FITTING_TYRE_THRESHOLD } from "@/constants/shop";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import { triggerLightHaptic } from "@/utils/haptics";
import { formatINR, type InquiryTotals } from "@/utils/whatsapp";

interface FloatingBagBarProps {
  totals: InquiryTotals;
  onPressReview: () => void;
}

export function FloatingBagBar({ totals, onPressReview }: FloatingBagBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (totals.totalTyres === 0) return null;

  const showPerkProgress = FREE_FITTING_TYRE_THRESHOLD > 0;
  const perkRatio = showPerkProgress
    ? Math.min(1, totals.totalTyres / FREE_FITTING_TYRE_THRESHOLD)
    : 0;
  const remainingForPerk = Math.max(
    0,
    FREE_FITTING_TYRE_THRESHOLD - totals.totalTyres
  );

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
          paddingBottom: Math.max(insets.bottom, spacing.md),
        },
      ]}
    >
      {showPerkProgress ? (
        <View style={styles.perkBlock}>
          <View style={styles.perkHeader}>
            <AppIcon
              name={
                totals.qualifiesForFreeFitting
                  ? "check-circle"
                  : "wrench-outline"
              }
              size={16}
              color={
                totals.qualifiesForFreeFitting ? colors.success : colors.primary
              }
            />
            <Text
              style={[
                typography.caption,
                styles.perkText,
                {
                  color: totals.qualifiesForFreeFitting
                    ? colors.success
                    : colors.text,
                },
              ]}
            >
              {totals.qualifiesForFreeFitting
                ? "Free Fitting in Vapi unlocked!"
                : `${totals.totalTyres}/${FREE_FITTING_TYRE_THRESHOLD} tyres · Add ${remainingForPerk} more for Free Fitting`}
            </Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: colors.backgroundSubtle },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(perkRatio * 100)}%`,
                  backgroundColor: totals.qualifiesForFreeFitting
                    ? colors.success
                    : colors.primary,
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.barRow}>
        <View style={styles.summaryCol}>
          <View style={styles.countRow}>
            <Text style={[typography.specPill, { color: colors.text }]}>
              {totals.totalTyres}{" "}
              {totals.totalTyres === 1 ? "tyre" : "tyres"}
            </Text>
            {totals.totalSavings > 0 ? (
              <View
                style={[
                  styles.savingsPill,
                  { backgroundColor: colors.savingsBg },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    styles.savingsText,
                    { color: colors.onSavings },
                  ]}
                >
                  Save {formatINR(totals.totalSavings)}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[typography.bodyMedium, { color: colors.textMuted }]}>
            {totals.estimatedTotal > 0
              ? `${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
              : "Quote on WhatsApp"}
          </Text>
        </View>

        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel="Open inquiry bag"
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: pressed
                ? colors.whatsappPressed
                : colors.whatsapp,
            },
          ]}
        >
          <AppIcon name="whatsapp" size={22} color={colors.onWhatsapp} />
          <Text
            style={[
              typography.bodyMedium,
              styles.ctaLabel,
              { color: colors.onWhatsapp },
            ]}
          >
            Inquiry
          </Text>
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
    paddingTop: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    ...Platform.select({
      ios: {
        shadowColor: "#1C1714",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        backdropFilter: "blur(14px)",
        boxShadow: "0 -4px 16px rgba(28, 23, 20, 0.08)",
      },
    }),
  },
  perkBlock: {
    gap: 6,
  },
  perkHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  perkText: {
    fontWeight: "700",
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  summaryCol: {
    flex: 1,
    gap: 2,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  savingsPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  savingsText: {
    fontWeight: "700",
  },
  cta: {
    minHeight: touchTarget.primaryCtaHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  ctaLabel: {
    fontWeight: "700",
  },
});
