import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  interpolate,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedCounterText } from "@/components/ui/AnimatedCounterText";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import {
  motion,
  radius,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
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
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();

  const dockAnimatedStyle = useAnimatedStyle(() => {
    if (withSafeAreaBottom || !scrollTabBar) {
      return { transform: [{ translateY: 0 }] };
    }
    const visibleOffset = -scrollTabBar.tabBarHeight.value;
    const hiddenOffset = -insets.bottom;
    return {
      transform: [
        {
          translateY: interpolate(
            scrollTabBar.tabBarHidden.value,
            [0, 1],
            [visibleOffset, hiddenOffset]
          ),
        },
      ],
    };
  }, [withSafeAreaBottom, insets.bottom, scrollTabBar]);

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

  const entering = motionEnabled
    ? SlideInDown.springify()
        .damping(motion.spring.sheet.damping)
        .stiffness(motion.spring.sheet.stiffness)
    : FadeIn.duration(motion.duration.tap);

  const exiting = motionEnabled
    ? SlideOutDown.duration(motion.duration.exit)
    : FadeOut.duration(motion.duration.tap);

  return (
    <Animated.View style={[styles.dockWrap, dockAnimatedStyle]}>
      <Animated.View
        entering={entering}
        exiting={exiting}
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
              <AnimatedCounterText
                value={tyreCountLabel}
                style={[
                  typography.bodyMedium,
                  tabularNums,
                  styles.countText,
                  { color: colors.text },
                ]}
              />
              <Text
                style={[
                  typography.bodyMedium,
                  { color: colors.textMuted },
                ]}
              >
                ·
              </Text>
              <AnimatedCounterText
                value={summaryDetail}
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
              />
            </View>
          </View>

          <PressableScale
            onPress={onPressReview}
            accessibilityRole="button"
            accessibilityLabel={`View bag, ${tyreCountLabel}`}
            style={[
              styles.cta,
              {
                backgroundColor: colors.primary,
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
          </PressableScale>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  outer: {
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
