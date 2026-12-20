import { useEffect } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import { motion, radius, spacing, tabularNums, typography } from "@/theme";
import type { VehicleFilter } from "@/types/tyre";

interface VehicleTileConfig {
  id: VehicleFilter;
  label: string;
  icon: AppIconName;
}

const VEHICLE_TILES: VehicleTileConfig[] = [
  { id: "all", label: "All", icon: "tire" },
  { id: "bike", label: "Bike", icon: "motorbike" },
  { id: "scooty", label: "Scooty", icon: "moped" },
];

interface VehicleFilterBarProps {
  activeFilter: VehicleFilter;
  counts: Record<VehicleFilter, number>;
  onSelectFilter: (filter: VehicleFilter) => void;
  mode?: "expanded" | "compact";
}

interface VehicleTileProps {
  tile: VehicleTileConfig;
  count: number;
  isSelected: boolean;
  mode: "expanded" | "compact";
  onPress: () => void;
}

function VehicleTile({
  tile,
  count,
  isSelected,
  mode,
  onPress,
}: VehicleTileProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const selectedProgress = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    selectedProgress.set(
      motionEnabled
        ? withTiming(isSelected ? 1 : 0, { duration: motion.duration.tap })
        : isSelected
          ? 1
          : 0
    );
  }, [isSelected, motionEnabled, selectedProgress]);

  const tileAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.surface, colors.primary]
    ),
    borderColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.border, colors.primaryPressed]
    ),
    transform: [
      {
        scale: interpolate(
          selectedProgress.value,
          [0, 1],
          [1, motion.scale.selectedTile]
        ),
      },
    ],
  }));

  if (mode === "compact") {
    return (
      <PressableScale
        onPress={onPress}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`Filter ${tile.label}, ${count} tyres`}
        style={styles.flexItem}
      >
        <Animated.View
          style={[
            styles.compactChip,
            isSelected ? styles.tileFlat : styles.tileRaised,
            { shadowColor: colors.neumorphicShadow },
            tileAnimatedStyle,
          ]}
        >
          <AppIcon
            name={tile.icon}
            size={18}
            color={isSelected ? colors.onPrimary : colors.primaryText}
          />
          <Text
            style={[
              styles.compactLabel,
              { color: isSelected ? colors.onPrimary : colors.text },
            ]}
            numberOfLines={1}
          >
            {tile.label}
          </Text>
          <Text
            style={[
              styles.compactCount,
              tabularNums,
              {
                color: isSelected ? colors.onPrimary : colors.textMuted,
                opacity: isSelected ? 0.9 : 1,
              },
            ]}
            numberOfLines={1}
          >
            {count}
          </Text>
        </Animated.View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`Filter ${tile.label}, ${count} tyres`}
      style={styles.flexItem}
    >
      <Animated.View
        style={[
          styles.tile,
          isSelected ? styles.tileFlat : styles.tileRaised,
          { shadowColor: colors.neumorphicShadow },
          tileAnimatedStyle,
        ]}
      >
        <AppIcon
          name={tile.icon}
          size={40}
          color={isSelected ? colors.onPrimary : colors.primary}
        />
        <Text
          style={[
            typography.bodyMedium,
            styles.tileLabel,
            { color: isSelected ? colors.onPrimary : colors.text },
          ]}
          numberOfLines={1}
        >
          {tile.label}
        </Text>
        <Text
          style={[
            typography.caption,
            tabularNums,
            styles.tileCount,
            {
              color: isSelected ? colors.onPrimary : colors.textMuted,
              opacity: isSelected ? 0.92 : 1,
            },
          ]}
          numberOfLines={1}
        >
          {count} ready
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

export function VehicleFilterBar({
  activeFilter,
  counts,
  onSelectFilter,
  mode = "expanded",
}: VehicleFilterBarProps) {
  return (
    <View style={mode === "compact" ? styles.compactRow : styles.tilesRow}>
      {VEHICLE_TILES.map((tile) => (
        <VehicleTile
          key={tile.id}
          tile={tile}
          count={counts[tile.id]}
          isSelected={activeFilter === tile.id}
          mode={mode}
          onPress={() => onSelectFilter(tile.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flexItem: {
    flex: 1,
  },
  tilesRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  tile: {
    minHeight: 102,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tileRaised: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  tileFlat: {
    ...Platform.select({
      ios: {
        shadowOpacity: 0,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  tileLabel: {
    marginTop: 2,
    fontWeight: "700",
    fontSize: 15,
    lineHeight: 19,
  },
  tileCount: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  compactRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  compactChip: {
    minHeight: 40,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  compactLabel: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
  },
  compactCount: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "600",
  },
});
