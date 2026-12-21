import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useMotionEnabled, useTheme } from "@/hooks";
import { motion } from "@/theme";

/**
 * Shared Reanimated shimmer style that respects OS Reduce Motion
 * and automatically pauses animations when the screen loses focus.
 */
export function useSkeletonShimmer() {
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

  return useAnimatedStyle(() => ({
    opacity: isFocused ? opacity.value : 0.7,
  }));
}

interface SkeletonBlockProps {
  shimmerStyle: ReturnType<typeof useSkeletonShimmer>;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBlock({ shimmerStyle, style }: SkeletonBlockProps) {
  const { colors } = useTheme();
  return (
    <Animated.View
      style={[{ backgroundColor: colors.backgroundSubtle }, style, shimmerStyle]}
    />
  );
}
