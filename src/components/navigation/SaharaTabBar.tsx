import type { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { useInquiry } from "@/store";
import { radius, spacing, tabularNums, touchTarget } from "@/theme";
import { triggerSelectionHaptic } from "@/utils/haptics";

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
  const { totals } = useInquiry();

  const bagCount = totals.totalTyres;
  const badgeText = bagCount > 99 ? "99+" : String(bagCount);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surfaceScrim,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.xs + 2),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const descriptor = descriptors[route.key];
        const meta = TAB_META[route.name] ?? {
          label: descriptor.options.title ?? route.name,
          icon: "circle-outline" as AppIconName,
          activeIcon: "circle" as AppIconName,
        };

        const handlePress = () => {
          triggerSelectionHaptic();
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
          <Pressable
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
            <View
              style={[
                styles.tabPill,
                isFocused && [
                  styles.tabPillActive,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.border,
                  },
                ],
              ]}
            >
              <View style={styles.iconWrap}>
                <AppIcon
                  name={isFocused ? meta.activeIcon : meta.icon}
                  size={24}
                  color={isFocused ? activeIconColor : inactiveColor}
                />
                {route.name === "bag" && bagCount > 0 ? (
                  <View
                    style={[
                      styles.badge,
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
                  </View>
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
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "stretch",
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
    borderWidth: 1,
    borderColor: "transparent",
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabPillActive: {
    transform: [{ scale: 0.98 }],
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
