import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Platform, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeOut,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { VehicleFilterBar } from "@/features/catalog/components/VehicleFilterBar";
import { useMotionEnabled, useTheme } from "@/hooks";
import { motion, radius, screenPadding, spacing, typography } from "@/theme";
import type { VehicleFilter } from "@/types/tyre";

interface CatalogHeaderProps {
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onPressVoiceSearch: () => void;
  isVoiceActive?: boolean;
  freshnessLabel: string | null;
  showCompactFilters: boolean;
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
  showCompactFilters,
  activeFilter,
  counts,
  onSelectFilter,
}: CatalogHeaderProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const focusProgress = useSharedValue(0);
  const micPulse = useSharedValue(1);

  useFocusEffect(
    useCallback(() => {
      if (isVoiceActive && motionEnabled) {
        micPulse.set(
          withRepeat(
            withSequence(
              withTiming(1.1, { duration: motion.duration.pulse }),
              withTiming(1, { duration: motion.duration.pulse })
            ),
            -1,
            false
          )
        );
      } else {
        cancelAnimation(micPulse);
        micPulse.set(1);
      }

      return () => {
        cancelAnimation(micPulse);
        micPulse.set(1);
      };
    }, [isVoiceActive, motionEnabled, micPulse])
  );

  const searchBarAnimStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focusProgress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  const micPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: micPulse.value }],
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
          borderBottomColor: showCompactFilters ? colors.border : "transparent",
        },
      ]}
    >
      {/* Brand Row */}
      <View style={styles.brandRow}>
        <View style={styles.brandLeft}>
          <View
            style={[
              styles.brandBadge,
              { backgroundColor: colors.logoBackdrop, borderColor: colors.border },
            ]}
          >
            <Image
              source={logoSource}
              style={styles.brandLogo}
              contentFit="contain"
              accessibilityLabel="SaharaTyre logo"
            />
          </View>
          <View style={styles.brandTextWrap}>
            <Text
              style={[
                typography.title,
                styles.brandName,
                { color: colors.text },
              ]}
              numberOfLines={1}
            >
              SaharaTyre
            </Text>
            <Text
              style={[typography.caption, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              Vapi
            </Text>
          </View>
        </View>

        {freshnessLabel ? (
          <View style={styles.freshnessWrap}>
            <AppIcon name="clock-outline" size={13} color={colors.textMuted} />
            <Text
              style={[styles.freshnessText, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {freshnessLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Full Search Bar with Embedded Mic */}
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
        <Animated.View style={micPulseStyle}>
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

      {/* Collapsed Slim Vehicle Chip Row when scrolled */}
      {showCompactFilters ? (
        <Animated.View
          entering={FadeIn.duration(motion.duration.tap)}
          exiting={FadeOut.duration(motion.duration.tap)}
          style={styles.compactFilterWrap}
        >
          <VehicleFilterBar
            mode="compact"
            activeFilter={activeFilter}
            counts={counts}
            onSelectFilter={onSelectFilter}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.xs + 2,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm + 2,
    borderBottomWidth: 1,
    zIndex: 10,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexShrink: 1,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md - 4,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
  brandTextWrap: {
    flexShrink: 1,
  },
  brandName: {
    fontSize: 19,
    lineHeight: 22,
  },
  freshnessWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  freshnessText: {
    fontSize: 12,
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
  compactFilterWrap: {
    paddingTop: 2,
  },
});
