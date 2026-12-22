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
import { useShopConfig } from "@/store";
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
  const { shopConfig } = useShopConfig();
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

  const rawThreshold = shopConfig.perks.freeFittingTyreThreshold;
  const threshold =
    typeof rawThreshold === "number" && rawThreshold > 0 ? rawThreshold : 0;
  const remainingForFreeFitting = Math.max(0, threshold - totals.totalTyres);
  const isFreeFittingUnlocked =
    threshold > 0 && totals.totalTyres >= threshold;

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
        {threshold > 0 ? (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.nudgeStrip,
              {
                backgroundColor: isFreeFittingUnlocked
                  ? colors.successSoft
                  : colors.accentSoft,
              },
            ]}
          >
            <AppIcon
              name="wrench-outline"
              size={15}
              color={isFreeFittingUnlocked ? colors.success : colors.primaryText}
            />
            <Text
              style={[
                styles.nudgeText,
                tabularNums,
                {
                  color: isFreeFittingUnlocked
                    ? colors.success
                    : colors.primaryText,
                },
              ]}
              numberOfLines={1}
            >
              {isFreeFittingUnlocked
                ? "Free fitting added ✓"
                : `Add ${remainingForFreeFitting} more for free fitting`}
            </Text>
          </View>
        ) : null}

        <PressableScale
          onPress={onPressReview}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`View bag, ${tyreCountLabel}${a11yTotal}`}
          style={styles.barRow}
        >
          <View style={styles.summaryRow}>
            <Text
              style={[
                typography.body,
                tabularNums,
                styles.countText,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {tyreCountLabel}
            </Text>
            <Text style={[styles.dotSeparator, { color: colors.textMuted }]}>
              ·
            </Text>
            <Text
              style={[
                tabularNums,
                styles.totalText,
                { color: colors.text },
              ]}
              numberOfLines={1}
            >
              {totalLabel}
            </Text>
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
  },
  nudgeStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: screenPadding.compact,
    paddingVertical: 7,
  },
  nudgeText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "700",
    flexShrink: 1,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm + 2,
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.sm,
  },
  summaryRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    minWidth: 0,
  },
  countText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    flexShrink: 0,
  },
  dotSeparator: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  totalText: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "800",
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  cta: {
    minHeight: touchTarget.minIcon,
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
