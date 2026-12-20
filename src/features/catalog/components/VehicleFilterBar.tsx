import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { radius, spacing, typography } from "@/theme";
import type { VehicleFilter } from "@/types/tyre";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface VehicleTileConfig {
  id: VehicleFilter;
  label: string;
  icon: AppIconName;
}

const VEHICLE_TILES: VehicleTileConfig[] = [
  { id: "all", label: "All 2W", icon: "tire" },
  { id: "bike", label: "Bike", icon: "motorbike" },
  { id: "scooty", label: "Scooty", icon: "moped" },
];

interface VehicleFilterBarProps {
  activeFilter: VehicleFilter;
  counts: Record<VehicleFilter, number>;
  onSelectFilter: (filter: VehicleFilter) => void;
  mode?: "expanded" | "compact";
}

export function VehicleFilterBar({
  activeFilter,
  counts,
  onSelectFilter,
  mode = "expanded",
}: VehicleFilterBarProps) {
  const { colors } = useTheme();

  const handleSelect = (filter: VehicleFilter) => {
    triggerSelectionHaptic();
    onSelectFilter(filter);
  };

  if (mode === "compact") {
    return (
      <View style={styles.compactRow}>
        {VEHICLE_TILES.map((tile) => {
          const isSelected = activeFilter === tile.id;
          return (
            <Pressable
              key={tile.id}
              onPress={() => handleSelect(tile.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter ${tile.label}, ${counts[tile.id]} tyres`}
              style={[
                styles.compactChip,
                isSelected ? styles.tilePressed : styles.tileRaised,
                {
                  backgroundColor: isSelected
                    ? colors.primary
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.primaryPressed
                    : colors.border,
                  shadowColor: colors.neumorphicShadow,
                },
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
                  {
                    color: isSelected
                      ? colors.onPrimary
                      : colors.textMuted,
                    opacity: isSelected ? 0.9 : 1,
                  },
                ]}
                numberOfLines={1}
              >
                {counts[tile.id]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.tilesRow}>
      {VEHICLE_TILES.map((tile) => {
        const isSelected = activeFilter === tile.id;
        return (
          <Pressable
            key={tile.id}
            onPress={() => handleSelect(tile.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Filter ${tile.label}, ${counts[tile.id]} tyres`}
            style={[
              styles.tile,
              isSelected ? styles.tilePressed : styles.tileRaised,
              {
                backgroundColor: isSelected ? colors.primary : colors.surface,
                borderColor: isSelected
                  ? colors.primaryPressed
                  : colors.border,
                shadowColor: colors.neumorphicShadow,
              },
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
                styles.tileCount,
                {
                  color: isSelected ? colors.onPrimary : colors.textMuted,
                  opacity: isSelected ? 0.92 : 1,
                },
              ]}
              numberOfLines={1}
            >
              {counts[tile.id]} ready
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tilesRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  tile: {
    flex: 1,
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
      web: {
        boxShadow:
          "0 4px 10px rgba(42, 33, 27, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
      },
    }),
  },
  tilePressed: {
    transform: [{ scale: 0.985 }],
    ...Platform.select({
      ios: {
        shadowOpacity: 0,
      },
      android: {
        elevation: 0,
      },
      web: {
        boxShadow: "inset 0 2px 6px rgba(42, 33, 27, 0.24)",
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
    flex: 1,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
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
