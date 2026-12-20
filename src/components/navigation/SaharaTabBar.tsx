import type { Tabs } from "expo-router";
import { useEffect, useRef, type ComponentProps } from "react";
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
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useInquiry } from "@/store";
import { useScrollTabBar } from "@/store/ScrollTabBarContext";
import { motion, radius, spacing, tabularNums, touchTarget } from "@/theme";

type SaharaTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

interface TabMeta {
  label: string;
  icon: AppIconName;
  activeIcon: AppIconName;
}

const TAB_META: Record<string, TabMeta> = {
  index: {
    label: "Tyres",
    icon: "tire",
    activeIcon: "tire",
  },
  offers: {
    label: "Offers",
    icon: "tag-outline",
    activeIcon: "tag",
  },
  bag: {
    label: "Bag",
    icon: "shopping-outline",
    activeIcon: "shopping",
  },
  shop: {
    label: "Shop",
    icon: "storefront-outline",
    activeIcon: "storefront",
  },
};

export function SaharaTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: SaharaTabBarProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const { totals } = useInquiry();
  const { tabBarHidden, tabBarHeight, showTabBar } = useScrollTabBar();

  const bagCount = totals.totalTyres;
  const badgeText = bagCount > 99 ? "99+" : String(bagCount);

  const prevBagCountRef = useRef(bagCount);
  const badgeScale = useSharedValue(1);
  const rowWidth = useSharedValue(0);
  const activeIndex = useSharedValue(state.index);
  const routeCount = Math.max(state.routes.length, 1);

  useEffect(() => {
    showTabBar();
    activeIndex.set(
      motionEnabled
        ? withTiming(state.index, { duration: motion.duration.tap })
        : state.index
    );
  }, [state.index, motionEnabled, activeIndex, showTabBar]);

  useEffect(() => {
    const prev = prevBagCountRef.current;
    prevBagCountRef.current = bagCount;

    if (bagCount > 0 && bagCount !== prev && motionEnabled) {
      badgeScale.set(
        withSequence(
          withTiming(1.24, { duration: motion.duration.tap * 0.65 }),
          withSpring(1, motion.spring.press)
        )
      );
    } else if (!motionEnabled) {
      badgeScale.set(1);
    }
  }, [bagCount, motionEnabled, badgeScale]);

  const handleBarLayout = (event: LayoutChangeEvent) => {
    const h = event.nativeEvent.layout.height;
    if (h > 0) {
      tabBarHeight.set(h);
    }
  };

  const handleRowLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0) {
      rowWidth.set(w);
    }
  };

  const barAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          tabBarHidden.value,
          [0, 1],
          [0, tabBarHeight.value + 8]
        ),
      },
    ],
  }));

  const indicatorAnimatedStyle = useAnimatedStyle(() => {
    const slotWidth = rowWidth.value / routeCount;
    const pillWidth = Math.min(Math.max(slotWidth - 8, 0), 88);
    const offset = activeIndex.value * slotWidth + (slotWidth - pillWidth) / 2;
    return {
      opacity: rowWidth.value > 0 ? 1 : 0,
      width: pillWidth,
      transform: [{ translateX: offset }],
    };
  });

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <Animated.View
      onLayout={handleBarLayout}
      style={[
        styles.bar,
        barAnimatedStyle,
        {
          backgroundColor: colors.surfaceScrim,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.xs + 2),
        },
      ]}
    >
      <View style={styles.tabsRow} onLayout={handleRowLayout}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activeIndicator,
            indicatorAnimatedStyle,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.border,
            },
          ]}
        />

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const descriptor = descriptors[route.key];
          const meta = TAB_META[route.name] ?? {
            label: descriptor.options.title ?? route.name,
            icon: "circle-outline" as AppIconName,
            activeIcon: "circle" as AppIconName,
          };

          const handlePress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const handleLongPress = () => {
            emitter.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          const activeColor = colors.primaryText;
          const activeIconColor = colors.primary;
          const inactiveColor = colors.textMuted;

          return (
            <PressableScale
              key={route.key}
              onPress={handlePress}
              onLongPress={handleLongPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={
                route.name === "bag" && bagCount > 0
                  ? `${meta.label}, ${bagCount} items`
                  : meta.label
              }
              style={styles.tabPressable}
            >
              <View style={styles.tabPill}>
                <View style={styles.iconWrap}>
                  <AppIcon
                    name={isFocused ? meta.activeIcon : meta.icon}
                    size={24}
                    color={isFocused ? activeIconColor : inactiveColor}
                  />
                  {route.name === "bag" && bagCount > 0 ? (
                    <Animated.View
                      entering={FadeIn.duration(motion.duration.tap)}
                      exiting={FadeOut.duration(motion.duration.tap)}
                      style={[
                        styles.badge,
                        badgeAnimatedStyle,
                        {
                          backgroundColor: colors.primary,
                          borderColor: colors.surface,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          tabularNums,
                          { color: colors.onPrimary },
                        ]}
                      >
                        {badgeText}
                      </Text>
                    </Animated.View>
                  ) : null}
                </View>

                <Text
                  style={[
                    styles.label,
                    {
                      color: isFocused ? activeColor : inactiveColor,
                      fontWeight: isFocused ? "700" : "500",
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.35}
                >
                  {meta.label}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingTop: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  tabsRow: {
    position: "relative",
    flexDirection: "row",
    alignItems: "stretch",
  },
  activeIndicator: {
    position: "absolute",
    top: 2,
    bottom: 2,
    left: 0,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  tabPressable: {
    flex: 1,
    minHeight: touchTarget.minIcon + 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPill: {
    width: "100%",
    maxWidth: 88,
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -5,
    right: -12,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 13,
    fontWeight: "800",
    textAlign: "center",
  },
  label: {
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.1,
  },
});
