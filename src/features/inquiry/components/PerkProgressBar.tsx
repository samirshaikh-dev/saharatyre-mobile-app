import { useEffect } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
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
 * Single source-of-truth card for the Vapi shop Free Fitting perk (2+ tyres).
 * - Below threshold: shows remaining tyres needed + animated progress bar + count (e.g. 1/2).
 * - At or above threshold: turns green and confirms "Free fitting added" automatically.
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
  const isUnlocked = threshold > 0 && totalTyres >= threshold;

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

  if (threshold <= 0) return null;

  const remaining = Math.max(0, threshold - totalTyres);

  if (isUnlocked) {
    return (
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          {
            backgroundColor: colors.successSoft,
            borderColor: colors.success,
          },
        ]}
      >
        <View
          style={[styles.iconTile, { backgroundColor: colors.success }]}
          accessible={false}
        >
          <AppIcon name="check" size={20} color={colors.onWhatsapp} />
        </View>
        <View style={styles.copy}>
          <Text
            style={[
              typography.bodyMedium,
              styles.unlockedTitle,
              { color: colors.success },
            ]}
          >
            Free fitting added
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Included at our Vapi shop
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[styles.iconTile, { backgroundColor: colors.accentSoft }]}
        accessible={false}
      >
        <AppIcon name="wrench-outline" size={20} color={colors.primaryText} />
      </View>

      <View style={styles.copy}>
        <Text
          style={[
            typography.bodyMedium,
            styles.lockedTitle,
            tabularNums,
            { color: colors.text },
          ]}
        >
          Add {remaining} more for{" "}
          <Text style={{ color: colors.primaryText, fontWeight: "800" }}>
            FREE fitting
          </Text>
        </Text>

        <View style={styles.progressRow}>
          <View
            onLayout={handleTrackLayout}
            style={[
              styles.track,
              { backgroundColor: colors.backgroundSubtle },
            ]}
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
          <Text
            style={[
              typography.caption,
              tabularNums,
              styles.ratioText,
              { color: colors.textSecondary },
            ]}
          >
            {totalTyres}/{threshold}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    flex: 1,
    gap: 6,
  },
  lockedTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  unlockedTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  track: {
    flex: 1,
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
  ratioText: {
    fontWeight: "700",
    fontSize: 13,
  },
});
