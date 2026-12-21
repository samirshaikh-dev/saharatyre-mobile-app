import { useEffect } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { useMotionEnabled, useTheme } from "@/hooks";
import {
  haptics,
  motion,
  radius,
  spacing,
  tabularNums,
  touchTarget,
} from "@/theme";

export interface SegmentedToggleOption<T extends string = string> {
  value: T;
  label: string;
  icon: AppIconName;
  count?: number;
  accessibilityLabel?: string;
}

export interface SegmentedToggleProps<T extends string = string> {
  options: readonly SegmentedToggleOption<T>[];
  value: T;
  onChange: (nextValue: T) => void;
}

const TRACK_PADDING = 4;

/**
 * Reusable segmented control for 2-4 options with a smooth, eased sliding thumb.
 * Automatically falls back to a horizontally scrolling chip row when given 5+ options.
 */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: SegmentedToggleProps<T>) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();

  const rawIndex = options.findIndex((opt) => opt.value === value);
  const activeIndex = rawIndex >= 0 ? rawIndex : 0;
  const count = Math.max(options.length, 1);

  const innerTrackWidth = useSharedValue(0);
  const thumbIndex = useSharedValue(activeIndex);

  useEffect(() => {
    thumbIndex.set(
      motionEnabled
        ? withTiming(activeIndex, {
            duration: motion.duration.segmented,
            easing: Easing.out(Easing.cubic),
          })
        : activeIndex
    );
  }, [activeIndex, motionEnabled, thumbIndex]);

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width;
    if (measured > 0 && innerTrackWidth.get() !== measured) {
      innerTrackWidth.set(measured);
    }
  };

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    const segmentWidth = innerTrackWidth.value / count;
    return {
      opacity: innerTrackWidth.value > 0 ? 1 : 0,
      width: segmentWidth,
      transform: [{ translateX: thumbIndex.value * segmentWidth }],
    };
  }, [count]);

  const handleSelect = (nextValue: T) => {
    if (nextValue === value) return;
    haptics.light();
    onChange(nextValue);
  };

  // Fallback for 5+ options: horizontally scrolling chip row
  if (options.length > 4) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollChipRow}
        accessibilityRole="tablist"
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          const isEmpty = option.count === 0;
          const a11yLabel =
            option.accessibilityLabel ??
            (typeof option.count === "number"
              ? `${option.label}, ${option.count} tyres`
              : option.label);

          return (
            <Pressable
              key={option.value}
              onPress={() => handleSelect(option.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={a11yLabel}
              style={[
                styles.scrollChip,
                {
                  backgroundColor: isSelected
                    ? colors.primaryPressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.primaryPressed
                    : colors.border,
                  opacity: isEmpty && !isSelected ? 0.5 : 1,
                },
              ]}
            >
              <AppIcon
                name={option.icon}
                size={20}
                color={isSelected ? colors.onPrimary : colors.text}
              />
              <Text
                style={[
                  styles.scrollChipLabel,
                  {
                    color: isSelected ? colors.onPrimary : colors.text,
                    fontWeight: isSelected ? "700" : "600",
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                {option.label}
              </Text>
              {typeof option.count === "number" && option.count > 0 ? (
                <Text
                  style={[
                    styles.countText,
                    tabularNums,
                    {
                      color: isSelected ? colors.onPrimary : colors.textMuted,
                    },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {option.count}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.track,
        {
          backgroundColor: colors.backgroundSubtle,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.trackInner} onLayout={handleTrackLayout}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            thumbAnimatedStyle,
            {
              backgroundColor: colors.primaryPressed,
              shadowColor: colors.neumorphicShadow,
            },
          ]}
        />

        {options.map((option) => {
          const isSelected = option.value === value;
          const isEmpty = option.count === 0;
          const showCount =
            typeof option.count === "number" && option.count > 0;
          const a11yLabel =
            option.accessibilityLabel ??
            (typeof option.count === "number"
              ? `${option.label}, ${option.count} tyres`
              : option.label);

          return (
            <Pressable
              key={option.value}
              onPress={() => handleSelect(option.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={a11yLabel}
              style={[
                styles.segment,
                isEmpty && !isSelected && styles.segmentDimmed,
              ]}
            >
              <View style={!isSelected ? styles.inactiveIconWrap : undefined}>
                <AppIcon
                  name={option.icon}
                  size={20}
                  color={isSelected ? colors.onPrimary : colors.text}
                />
              </View>

              <Text
                style={[
                  styles.label,
                  isSelected ? styles.labelActive : styles.labelInactive,
                  {
                    color: isSelected ? colors.onPrimary : colors.text,
                  },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                maxFontSizeMultiplier={1.2}
              >
                {option.label}
              </Text>

              {showCount ? (
                isSelected ? (
                  <View
                    style={[
                      styles.activeCountPill,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeCountText,
                        tabularNums,
                        { color: colors.onPrimary },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.15}
                    >
                      {option.count}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.countText,
                      tabularNums,
                      { color: colors.textMuted },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                  >
                    {option.count}
                  </Text>
                )
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: touchTarget.primaryCtaHeight,
    width: "100%",
    borderRadius: radius.full,
    borderWidth: 1,
    padding: TRACK_PADDING,
  },
  trackInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  thumb: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.full,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.24,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  segment: {
    flex: 1,
    minWidth: touchTarget.minIcon,
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    gap: 4,
  },
  segmentDimmed: {
    opacity: 0.45,
  },
  inactiveIconWrap: {
    opacity: 0.7,
  },
  label: {
    flexShrink: 1,
  },
  labelActive: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "700",
  },
  labelInactive: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: "600",
  },
  activeCountPill: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  activeCountText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "800",
  },
  countText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
  },
  scrollChipRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: 2,
  },
  scrollChip: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  scrollChipLabel: {
    fontSize: 15,
    lineHeight: 19,
  },
});
