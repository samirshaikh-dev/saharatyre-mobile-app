import { useMemo } from "react";
import { Platform, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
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
}

export function CatalogHeader({
  searchQuery,
  onChangeSearchQuery,
  onPressVoiceSearch,
  isVoiceActive = false,
  freshnessLabel,
  activeFilter,
  counts,
  onSelectFilter,
}: CatalogHeaderProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const focusProgress = useSharedValue(0);

  const vehicleOptions = useMemo<readonly SegmentedToggleOption<VehicleFilter>[]>(
    () => [
      { value: "bike", label: "Bike", icon: "motorbike", count: counts.bike },
      { value: "scooty", label: "Scooty", icon: "moped", count: counts.scooty },
    ],
    [counts.bike, counts.scooty]
  );

  const searchBarAnimStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focusProgress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  const handleFocus = () => {
    focusProgress.set(
      motionEnabled
        ? withTiming(1, { duration: motion.duration.tap })
        : 1
    );
  };

  const handleBlur = () => {
    focusProgress.set(
      motionEnabled
        ? withTiming(0, { duration: motion.duration.tap })
        : 0
    );
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surfaceScrim,
          borderBottomColor: colors.border,
        },
      ]}
    >
      {/* Shared Brand Header */}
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
                style={[styles.freshnessText, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {freshnessLabel}
              </Text>
            </View>
          ) : null
        }
      />

      {/* Search Bar & Sticky Segmented Vehicle Toggle */}
      <View style={styles.controlsWrap}>
        <Animated.View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surface },
            searchBarAnimStyle,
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

        <SegmentedToggle
          options={vehicleOptions}
          value={activeFilter}
          onChange={onSelectFilter}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  controlsWrap: {
    paddingHorizontal: screenPadding.compact,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm + 2,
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
