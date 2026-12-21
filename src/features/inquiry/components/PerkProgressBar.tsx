import { useEffect } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useShopConfig } from "@/store";
import { motion, radius, spacing, tabularNums, typography } from "@/theme";

interface PerkProgressBarProps {
  totalTyres: number;
}

/**
 * Progress-to-perk bar for the real Vapi shop offer (Free Fitting on 2+ tyres).
 * Shown ONLY while the offer is still locked; hides once unlocked so the
 * free-fitting toggle card is the single source of truth.
 */
export function PerkProgressBar({ totalTyres }: PerkProgressBarProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();
  const motionEnabled = useMotionEnabled();

  const rawThreshold = shopConfig.perks.freeFittingTyreThreshold;
  const threshold =
    typeof rawThreshold === "number" && rawThreshold > 0 ? rawThreshold : 0;
  const ratio =
    threshold > 0 ? Math.max(0, Math.min(totalTyres / threshold, 1)) : 0;
  const isLocked = threshold > 0 && totalTyres < threshold;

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

  if (!isLocked) return null;

  const remaining = threshold - totalTyres;

  return (
    <Animated.View
      entering={motionEnabled ? FadeIn.duration(motion.duration.tap) : undefined}
      exiting={motionEnabled ? FadeOut.duration(motion.duration.tap) : undefined}
      style={styles.wrap}
    >
      <View style={styles.labelRow}>
        <AppIcon
          name="wrench-outline"
          size={15}
          color={colors.primaryText}
        />
        <Text
          style={[
            typography.caption,
            tabularNums,
            styles.label,
            { color: colors.textSecondary },
          ]}
        >
          Add {remaining} more {remaining === 1 ? "tyre" : "tyres"} for free
          fitting
        </Text>
      </View>

      <View
        onLayout={handleTrackLayout}
        style={[styles.track, { backgroundColor: colors.backgroundSubtle }]}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: threshold,
          now: totalTyres,
        }}
      >
        <Animated.View
          style={[
            styles.fill,
            fillAnimatedStyle,
            { backgroundColor: colors.primary },
          ]}
        />
      </View>
    </Animated.View>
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
    fontWeight: "600",
    flexShrink: 1,
  },
  track: {
    height: 7,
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
