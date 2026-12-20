import { useFocusEffect } from "expo-router";
import { memo, useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useMotionEnabled, useTheme } from "@/hooks";
import { motion, radius, spacing, touchTarget } from "@/theme";

interface TyreCardSkeletonProps {
  count?: number;
}

function TyreCardSkeletonItem({
  shimmerStyle,
}: {
  shimmerStyle: ReturnType<typeof useAnimatedStyle>;
}) {
  const { colors } = useTheme();
  const blockBg = colors.backgroundSubtle;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Animated.View
        style={[styles.imageBox, { backgroundColor: blockBg }, shimmerStyle]}
      />

      <View style={styles.rightCol}>
        <View style={styles.infoBlock}>
          <Animated.View
            style={[styles.sizeBar, { backgroundColor: blockBg }, shimmerStyle]}
          />
          <Animated.View
            style={[
              styles.brandBar,
              { backgroundColor: blockBg },
              shimmerStyle,
            ]}
          />
          <Animated.View
            style={[styles.fitsBar, { backgroundColor: blockBg }, shimmerStyle]}
          />
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceCol}>
            <Animated.View
              style={[
                styles.priceBar,
                { backgroundColor: blockBg },
                shimmerStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.tagBar,
                { backgroundColor: blockBg },
                shimmerStyle,
              ]}
            />
          </View>
          <Animated.View
            style={[
              styles.addPill,
              { backgroundColor: blockBg },
              shimmerStyle,
            ]}
          />
        </View>
      </View>
    </View>
  );
}

function TyreCardSkeletonListComponent({ count = 5 }: TyreCardSkeletonProps) {
  const motionEnabled = useMotionEnabled();
  const [isFocused, setIsFocused] = useState(true);
  const opacity = useSharedValue(motionEnabled ? 0.45 : 0.7);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      if (motionEnabled) {
        opacity.set(
          withRepeat(
            withSequence(
              withTiming(0.9, { duration: motion.duration.shimmer }),
              withTiming(0.4, { duration: motion.duration.shimmer })
            ),
            -1,
            false
          )
        );
      } else {
        opacity.set(0.7);
      }

      return () => {
        setIsFocused(false);
        cancelAnimation(opacity);
      };
    }, [motionEnabled, opacity])
  );

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: isFocused ? opacity.value : 0.7,
  }));

  return (
    <View
      style={styles.list}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading tyres"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <TyreCardSkeletonItem key={idx} shimmerStyle={shimmerStyle} />
      ))}
    </View>
  );
}

export const TyreCardSkeletonList = memo(TyreCardSkeletonListComponent);

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm + 2,
  },
  card: {
    flexDirection: "row",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 10,
    gap: 10,
    alignItems: "center",
    minHeight: 148,
  },
  imageBox: {
    width: 108,
    height: 108,
    borderRadius: radius.md - 4,
    alignSelf: "flex-start",
  },
  rightCol: {
    flex: 1,
    justifyContent: "space-between",
    gap: 10,
  },
  infoBlock: {
    gap: 6,
  },
  sizeBar: {
    height: 20,
    width: "58%",
    borderRadius: 6,
  },
  brandBar: {
    height: 15,
    width: "76%",
    borderRadius: 6,
  },
  fitsBar: {
    height: 13,
    width: "64%",
    borderRadius: 6,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  priceCol: {
    gap: 5,
    flex: 1,
  },
  priceBar: {
    height: 24,
    width: 84,
    borderRadius: 6,
  },
  tagBar: {
    height: 14,
    width: 68,
    borderRadius: 5,
  },
  addPill: {
    width: 78,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
  },
});
