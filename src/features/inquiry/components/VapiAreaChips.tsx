import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useShopConfig } from "@/store";
import { motion, radius, spacing, touchTarget, typography } from "@/theme";
import type { VapiArea } from "@/types/tyre";

interface VapiAreaChipsProps {
  selectedArea: VapiArea | null;
  onSelectArea: (area: VapiArea | null) => void;
}

interface AreaChipProps {
  area: VapiArea;
  isSelected: boolean;
  onPress: () => void;
}

function AreaChip({ area, isSelected, onPress }: AreaChipProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const progress = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    progress.set(
      motionEnabled
        ? withTiming(isSelected ? 1 : 0, { duration: motion.duration.tap })
        : isSelected
          ? 1
          : 0
    );
  }, [isSelected, motionEnabled, progress]);

  const chipAnimStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.surface, colors.primary]
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`Vapi area ${area}`}
    >
      <Animated.View style={[styles.chip, chipAnimStyle]}>
        <Text
          style={[
            typography.bodyMedium,
            styles.chipLabel,
            { color: isSelected ? colors.onPrimary : colors.text },
          ]}
        >
          {area}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

export function VapiAreaChips({
  selectedArea,
  onSelectArea,
}: VapiAreaChipsProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <AppIcon
          name="map-marker-outline"
          size={18}
          color={colors.primary}
        />
        <Text
          style={[typography.bodyMedium, styles.heading, { color: colors.text }]}
        >
          Your Vapi Area (1-Tap)
        </Text>
      </View>

      <View style={styles.chipsRow}>
        {shopConfig.serviceAreas.map((area) => {
          const isSelected = selectedArea === area;
          return (
            <AreaChip
              key={area}
              area={area}
              isSelected={isSelected}
              onPress={() => onSelectArea(isSelected ? null : area)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heading: {
    fontWeight: "700",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTarget.minIcon,
    minWidth: 84,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  chipLabel: {
    fontWeight: "700",
  },
});
