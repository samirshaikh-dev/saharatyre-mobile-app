import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import { triggerLightHaptic } from "@/utils/haptics";

export type PrimaryButtonVariant = "primary" | "whatsapp" | "secondary";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: PrimaryButtonVariant;
  icon?: AppIconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const AnimatedView = Animated.View;

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  style,
  accessibilityLabel,
}: PrimaryButtonProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgColors = {
    primary: { idle: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary },
    whatsapp: { idle: colors.whatsapp, pressed: colors.whatsappPressed, fg: colors.onWhatsapp },
    secondary: { idle: colors.backgroundSubtle, pressed: colors.border, fg: colors.text },
  }[variant];

  const handlePressIn = () => {
    if (disabled || reducedMotion) return;
    scale.set(withSpring(0.96, { damping: 18, stiffness: 320 }));
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.set(withSpring(1, { damping: 16, stiffness: 280 }));
  };

  const handlePress = () => {
    if (disabled) return;
    triggerLightHaptic();
    onPress();
  };

  return (
    <AnimatedView style={[animatedStyle, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: disabled
              ? colors.outOfStock
              : pressed
                ? bgColors.pressed
                : bgColors.idle,
          },
        ]}
      >
        {icon ? <AppIcon name={icon} size={22} color={bgColors.fg} /> : null}
        <Text style={[typography.bodyMedium, styles.label, { color: bgColors.fg }]}>
          {label}
        </Text>
      </Pressable>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  label: {
    fontWeight: "700",
  },
});
