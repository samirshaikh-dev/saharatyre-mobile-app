import { usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  interpolate,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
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
  /** Set false when docked above the bottom tab bar. */
  withSafeAreaBottom?: boolean;
  /** Reports measured bar height (including vertical gap) for list bottom padding. */
  onHeightChange?: (height: number) => void;
}

const FLOAT_GAP = 10;

export function FloatingBagBar({
  totals,
  onPressReview,
  withSafeAreaBottom = true,
  onHeightChange,
}: FloatingBagBarProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const scrollTabBar = useOptionalScrollTabBar();

  const prevCountRef = useRef(totals.totalTyres);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    const prev = prevCountRef.current;
    prevCountRef.current = totals.totalTyres;

    if (
      totals.totalTyres > 0 &&
      prev > 0 &&
      totals.totalTyres !== prev &&
      motionEnabled
    ) {
      pulseScale.set(
        withSequence(
          withTiming(1.025, { duration: motion.duration.tap * 0.6 }),
          withSpring(1, motion.spring.press)
        )
      );
    } else if (!motionEnabled) {
      pulseScale.set(1);
    }
  }, [totals.totalTyres, motionEnabled, pulseScale]);

  const dockAnimatedStyle = useAnimatedStyle(() => {
    const bottomSafe = Math.max(insets.bottom, FLOAT_GAP);
    if (withSafeAreaBottom || !scrollTabBar) {
      return {
        transform: [{ translateY: -(bottomSafe + FLOAT_GAP) }],
      };
    }
    const visibleOffset = -(scrollTabBar.tabBarHeight.value + FLOAT_GAP);
    const hiddenOffset = -(bottomSafe + FLOAT_GAP);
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

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const isOnBagRoute = pathname === "/bag" || pathname.endsWith("/bag");
  if (totals.totalTyres === 0 || isOnBagRoute) return null;

  const tyreCountLabel = `${totals.totalTyres} ${
    totals.totalTyres === 1 ? "tyre" : "tyres"
  }`;

  const totalLabel =
    totals.estimatedTotal > 0
      ? `${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? "+" : ""}`
      : "Quote";

  const a11yTotal =
    totals.estimatedTotal > 0
      ? `, total ${totals.estimatedTotal.toLocaleString("en-IN")} rupees`
      : ", quote on WhatsApp";

  const entering = motionEnabled
    ? SlideInDown.springify()
        .damping(motion.spring.sheet.damping)
        .stiffness(motion.spring.sheet.stiffness)
    : FadeIn.duration(motion.duration.tap);

  const exiting = motionEnabled
    ? SlideOutDown.duration(motion.duration.exit)
    : FadeOut.duration(motion.duration.tap);

  const handleCardLayout = (event: LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    if (h > 0) {
      onHeightChange?.(h + FLOAT_GAP);
    }
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.dockWrap, dockAnimatedStyle]}
    >
      <Animated.View entering={entering} exiting={exiting}>
        <Animated.View style={pulseAnimatedStyle} onLayout={handleCardLayout}>
          <PressableScale
            onPress={onPressReview}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={`View bag, ${tyreCountLabel}${a11yTotal}`}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.neumorphicShadow,
              },
            ]}
          >
            <View style={styles.leftCol}>
              <Text
                style={[
                  typography.caption,
                  tabularNums,
                  styles.countText,
                  { color: colors.textMuted },
                ]}
                numberOfLines={1}
              >
                {tyreCountLabel}
              </Text>

              <View style={styles.priceRow}>
                <AnimatedCounterText
                  value={totalLabel}
                  style={[
                    typography.priceHero,
                    tabularNums,
                    styles.totalText,
                    { color: colors.text },
                  ]}
                  numberOfLines={1}
                />

                {totals.totalSavings > 0 ? (
                  <View
                    style={[
                      styles.savingsPill,
                      { backgroundColor: colors.savingsBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.savingsText,
                        tabularNums,
                        { color: colors.onSavings },
                      ]}
                      numberOfLines={1}
                    >
                      Save {formatINR(totals.totalSavings)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View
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
                numberOfLines={1}
              >
                View bag
              </Text>
              <AppIcon name="arrow-right" size={18} color={colors.onPrimary} />
            </View>
          </PressableScale>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 0,
    zIndex: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm + 2,
    borderRadius: 22,
    borderWidth: 1,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  leftCol: {
    flex: 1,
    justifyContent: "center",
    gap: 2,
  },
  countText: {
    fontWeight: "600",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  totalText: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: "800",
  },
  savingsPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm - 2,
  },
  savingsText: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
  },
  cta: {
    minHeight: touchTarget.primaryCtaHeight,
    paddingHorizontal: spacing.md,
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
