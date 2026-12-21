import { useMemo, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { BrandHeader } from "@/components/ui/BrandHeader";
import { PressableScale } from "@/components/ui/PressableScale";
import {
  SegmentedToggle,
  type SegmentedToggleOption,
} from "@/components/ui/SegmentedToggle";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import { motion, radius, screenPadding, spacing } from "@/theme";
import type { VehicleFilter } from "@/types/tyre";

interface CatalogHeaderProps {
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onPressVoiceSearch: () => void;
  isVoiceActive?: boolean;
  freshnessLabel: string | null;
  activeFilter: VehicleFilter;
  counts: Record<VehicleFilter, number>;
  onSelectFilter: (filter: VehicleFilter) => void;
  onHeightChange?: (height: number) => void;
}

const SEARCH_ROW_COLLAPSE_PX = 58;

export function CatalogHeader({
  searchQuery,
  onChangeSearchQuery,
  onPressVoiceSearch,
  isVoiceActive = false,
  freshnessLabel,
  activeFilter,
  counts,
  onSelectFilter,
  onHeightChange,
}: CatalogHeaderProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const scrollTabBar = useOptionalScrollTabBar();
  const focusProgress = useSharedValue(0);
  const [searchFocused, setSearchFocused] = useState(false);

  const keepSearchVisible = searchFocused || searchQuery.length > 0;

  const vehicleOptions = useMemo<readonly SegmentedToggleOption<VehicleFilter>[]>(
    () => [
      { value: "all", label: "All", icon: "tire", count: counts.all },
      { value: "bike", label: "Bike", icon: "motorbike", count: counts.bike },
      { value: "scooty", label: "Scooty", icon: "moped", count: counts.scooty },
    ],
    [counts.all, counts.bike, counts.scooty]
  );

  const searchBarBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focusProgress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  const searchRowCollapseStyle = useAnimatedStyle(() => {
    if (!motionEnabled || !scrollTabBar || keepSearchVisible) {
      return {
        opacity: 1,
        transform: [{ translateY: 0 }],
      };
    }
    const hidden = scrollTabBar.tabBarHidden.value;
    return {
      opacity: interpolate(hidden, [0, 1], [1, 0]),
      transform: [
        { translateY: interpolate(hidden, [0, 1], [0, -SEARCH_ROW_COLLAPSE_PX]) },
      ],
    };
  }, [motionEnabled, scrollTabBar, keepSearchVisible]);

  const toggleShiftStyle = useAnimatedStyle(() => {
    if (!motionEnabled || !scrollTabBar || keepSearchVisible) {
      return { transform: [{ translateY: 0 }] };
    }
    const hidden = scrollTabBar.tabBarHidden.value;
    return {
      transform: [
        { translateY: interpolate(hidden, [0, 1], [0, -SEARCH_ROW_COLLAPSE_PX]) },
      ],
    };
  }, [motionEnabled, scrollTabBar, keepSearchVisible]);

  const handleFocus = () => {
    setSearchFocused(true);
    focusProgress.set(
      motionEnabled ? withTiming(1, { duration: motion.duration.tap }) : 1
    );
  };

  const handleBlur = () => {
    setSearchFocused(false);
    focusProgress.set(
      motionEnabled ? withTiming(0, { duration: motion.duration.tap }) : 0
    );
  };

  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    if (h > 0) {
      onHeightChange?.(h);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      onLayout={handleHeaderLayout}
      style={styles.wrapper}
    >
      {/* Pinned Shared Brand Header */}
      <View style={[styles.brandLayer, { backgroundColor: colors.surface }]}>
        <BrandHeader
          showBottomBorder={false}
          rightSlot={
            freshnessLabel ? (
              <View style={styles.freshnessWrap}>
                <AppIcon
                  name="clock-outline"
                  size={13}
                  color={colors.textSecondary}
                />
                <Text
                  style={[
                    styles.freshnessText,
                    { color: colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {freshnessLabel}
                </Text>
              </View>
            ) : null
          }
        />
      </View>

      {/* Collapsible Search Bar (slides behind BrandHeader on scroll down) */}
      <Animated.View
        style={[
          styles.searchLayer,
          { backgroundColor: colors.surface },
          searchRowCollapseStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surface },
            searchBarBorderStyle,
          ]}
        >
          <AppIcon name="magnify" size={20} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={onChangeSearchQuery}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search size or brand"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel="Search tyre size, brand, or vehicle model"
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchQuery.length > 0 ? (
            <PressableScale
              onPress={() => onChangeSearchQuery("")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearBtn}
            >
              <AppIcon name="close-circle" size={18} color={colors.textMuted} />
            </PressableScale>
          ) : null}
          <PressableScale
            onPress={onPressVoiceSearch}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Voice search tyre size or brand"
            style={[
              styles.micButton,
              {
                backgroundColor: isVoiceActive
                  ? colors.accentSoft
                  : colors.backgroundSubtle,
                borderColor: isVoiceActive ? colors.primary : colors.border,
                shadowColor: colors.neumorphicShadow,
              },
            ]}
          >
            <AppIcon
              name="microphone-outline"
              size={20}
              color={colors.primaryText}
            />
          </PressableScale>
        </Animated.View>
      </Animated.View>

      {/* Pinned Segmented Vehicle Toggle (glides up beneath BrandHeader when search hides) */}
      <Animated.View
        style={[
          styles.toggleLayer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
          toggleShiftStyle,
        ]}
      >
        <SegmentedToggle
          options={vehicleOptions}
          value={activeFilter}
          onChange={onSelectFilter}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  brandLayer: {
    zIndex: 3,
  },
  searchLayer: {
    zIndex: 1,
    paddingHorizontal: screenPadding.compact,
    paddingBottom: spacing.sm + 2,
  },
  toggleLayer: {
    zIndex: 2,
    paddingHorizontal: screenPadding.compact,
    paddingBottom: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  freshnessWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  freshnessText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "600",
  },
  searchBar: {
    minHeight: 48,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 10,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as Record<string, string>,
    }),
  },
  clearBtn: {
    padding: 6,
  },
  micButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
});
