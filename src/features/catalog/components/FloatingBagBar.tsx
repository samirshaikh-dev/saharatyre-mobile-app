import { usePathname } from "expo-router";
import {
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
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import {
  motion,
  radius,
  screenPadding,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
import { formatINR, type InquiryTotals } from "@/utils/whatsapp";

interface FloatingBagBarProps {
  totals: InquiryTotals;
  onPressReview: () => void;
  /** Set false when docked directly on top of the bottom tab bar. */
  withSafeAreaBottom?: boolean;
  /** Reports measured bar height for list bottom padding. */
  onHeightChange?: (height: number) => void;
}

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
    ? SlideInDown.duration(motion.duration.entrance)
    : FadeIn.duration(motion.duration.tap);

  const exiting = motionEnabled
    ? SlideOutDown.duration(motion.duration.exit)
    : FadeOut.duration(motion.duration.tap);

  const handleBarLayout = (event: LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    if (h > 0) {
      onHeightChange?.(h);
    }
  };

  return (
    <Animated.View style={[styles.dockWrap, dockAnimatedStyle]}>
      <Animated.View
        entering={entering}
        exiting={exiting}
        onLayout={handleBarLayout}
        style={[
          styles.barOuter,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: withSafeAreaBottom
              ? Math.max(insets.bottom, spacing.sm)
              : spacing.sm,
          },
        ]}
      >
        <PressableScale
          onPress={onPressReview}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`View bag, ${tyreCountLabel}${a11yTotal}`}
          style={styles.barRow}
        >
          <View style={styles.leftCol}>
            <Text
              style={[
                typography.caption,
                tabularNums,
                styles.countText,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {tyreCountLabel}
            </Text>

            <View style={styles.priceRow}>
              <Text
                style={[
                  typography.priceHero,
                  tabularNums,
                  styles.totalText,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                {totalLabel}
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

      {/* Solid backing strip behind system nav inset when tab bar hides on scroll */}
      {!withSafeAreaBottom && insets.bottom > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.safeBacking,
            { height: insets.bottom, backgroundColor: colors.surface },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 12,
  },
  barOuter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.sm,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm + 2,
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
  safeBacking: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "100%",
  },
});
