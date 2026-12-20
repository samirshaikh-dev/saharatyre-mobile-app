import {
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTheme } from "@/hooks";
import {
  radius,
  spacing,
  touchTarget,
  typography,
  type HapticKind,
} from "@/theme";

export type PrimaryButtonVariant = "primary" | "whatsapp" | "secondary";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: PrimaryButtonVariant;
  icon?: AppIconName;
  disabled?: boolean;
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  haptic = "none",
  style,
  accessibilityLabel,
}: PrimaryButtonProps) {
  const { colors } = useTheme();

  const bgColors = {
    primary: { idle: colors.primary, fg: colors.onPrimary },
    whatsapp: { idle: colors.whatsapp, fg: colors.onWhatsapp },
    secondary: { idle: colors.backgroundSubtle, fg: colors.text },
  }[variant];

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic={haptic}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.button,
        {
          backgroundColor: disabled ? colors.outOfStock : bgColors.idle,
        },
        style,
      ]}
    >
      {icon ? <AppIcon name={icon} size={22} color={bgColors.fg} /> : null}
      <Text style={[typography.bodyMedium, styles.label, { color: bgColors.fg }]}>
        {label}
      </Text>
    </PressableScale>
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
