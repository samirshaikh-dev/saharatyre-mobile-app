import type { ReactNode } from "react";
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useMotionEnabled } from "@/hooks/useMotionEnabled";
import { haptics, motion, type HapticKind } from "@/theme/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps
  extends Omit<PressableProps, "style" | "children"> {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Target scale while pressed. Defaults to `motion.scale.press` (0.96). */
  scaleTo?: number;
  /** Optional haptic fired on press. Defaults to `"none"`. */
  haptic?: HapticKind;
}

export function PressableScale({
  children,
  style,
  scaleTo = motion.scale.press,
  haptic = "none",
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const motionEnabled = useMotionEnabled();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    if (!disabled && motionEnabled) {
      scale.set(withSpring(scaleTo, motion.spring.press));
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    if (motionEnabled) {
      scale.set(withSpring(1, motion.spring.press));
    } else if (scale.get() !== 1) {
      scale.set(1);
    }
    onPressOut?.(event);
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled) return;
    if (haptic === "light") {
      haptics.light();
    } else if (haptic === "success") {
      haptics.success();
    }
    onPress?.(event);
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}
