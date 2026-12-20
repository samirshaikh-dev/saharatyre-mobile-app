import { useEffect } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { FREE_FITTING_TYRE_THRESHOLD } from "@/constants/shop";
import { useMotionEnabled, useTheme } from "@/hooks";
import { motion, radius, spacing, tabularNums, typography } from "@/theme";

interface PerkProgressBarProps {
  totalTyres: number;
}

/**
 * Progress-to-perk bar for the real Vapi shop offer (Free Fitting on 2+ tyres).
 * Animates only `transform: [{ translateX }]` on the UI thread using a track
 * width measured once on layout.
 */
export function PerkProgressBar({ totalTyres }: PerkProgressBarProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();

  const threshold = FREE_FITTING_TYRE_THRESHOLD;
  const ratio =
    threshold > 0 ? Math.max(0, Math.min(totalTyres / threshold, 1)) : 0;
  const unlocked = threshold > 0 && totalTyres >= threshold;

  const progress = useSharedValue(ratio);
  const trackWidth = useSharedValue(0);

  useEffect(() => {
    progress.set(
      motionEnabled
        ? withTiming(ratio, { duration: motion.duration.entrance })
        : ratio
    );
  }, [ratio, motionEnabled, progress]);

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0 && trackWidth.get() !== w) {
      trackWidth.set(w);
    }
  };

  const fillAnimatedStyle = useAnimatedStyle(() => {
    const w = trackWidth.value;
    if (w <= 0) {
      return { opacity: 0, transform: [{ translateX: 0 }] };
    }
    return {
      opacity: 1,
      transform: [{ translateX: -w * (1 - progress.value) }],
    };
  });

  if (!threshold || threshold <= 0) return null;

  const remaining = Math.max(0, threshold - totalTyres);

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <AppIcon
          name={unlocked ? "check-circle" : "wrench-outline"}
          size={16}
          color={unlocked ? colors.success : colors.primaryText}
        />
        <Text
          style={[
            typography.caption,
            tabularNums,
            styles.label,
            { color: unlocked ? colors.success : colors.textSecondary },
          ]}
        >
          {unlocked
            ? `Free Fitting in Vapi unlocked (${threshold}+ tyres)`
            : `${totalTyres}/${threshold} tyres — add ${remaining} more for Free Fitting in Vapi`}
        </Text>
      </View>

      <View
        onLayout={handleTrackLayout}
        style={[styles.track, { backgroundColor: colors.backgroundSubtle }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: threshold, now: Math.min(totalTyres, threshold) }}
      >
        <Animated.View
          style={[
            styles.fill,
            fillAnimatedStyle,
            { backgroundColor: unlocked ? colors.success : colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontWeight: "700",
    flexShrink: 1,
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.full,
  },
});
