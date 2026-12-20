import { useEffect, useRef } from "react";
import { type StyleProp, type TextProps, type TextStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useMotionEnabled } from "@/hooks/useMotionEnabled";
import { motion } from "@/theme/motion";

export interface AnimatedCounterTextProps extends Omit<TextProps, "style"> {
  value: string | number;
  style?: StyleProp<TextStyle>;
}

/**
 * Animates numeric/summary text changes with a crisp, overshoot-free
 * vertical micro-slide and fade on the UI thread.
 */
export function AnimatedCounterText({
  value,
  style,
  ...rest
}: AnimatedCounterTextProps) {
  const motionEnabled = useMotionEnabled();
  const prevValueRef = useRef(value);
  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    const prev = prevValueRef.current;
    if (prev === value) return;

    const isIncreasing =
      typeof value === "number" && typeof prev === "number"
        ? value > prev
        : true;
    prevValueRef.current = value;

    if (!motionEnabled) {
      opacity.set(1);
      translateY.set(0);
      return;
    }

    opacity.set(0.3);
    translateY.set(isIncreasing ? 5 : -5);
    opacity.set(withTiming(1, { duration: motion.duration.tap }));
    translateY.set(withTiming(0, { duration: motion.duration.tap }));
  }, [value, motionEnabled, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.Text {...rest} style={[style, animatedStyle]}>
      {value}
    </Animated.Text>
  );
}
