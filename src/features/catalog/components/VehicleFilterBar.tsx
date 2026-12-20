import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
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
  lastPickFilter: VehicleFilter | null;
  counts: Record<VehicleFilter, number>;
  onSelectFilter: (filter: VehicleFilter) => void;
}

export function VehicleFilterBar({
  activeFilter,
  lastPickFilter,
  counts,
  onSelectFilter,
}: VehicleFilterBarProps) {
  const { colors } = useTheme();

  const handleSelect = (filter: VehicleFilter) => {
    triggerSelectionHaptic();
    onSelectFilter(filter);
  };

  const showLastPick =
    lastPickFilter !== null &&
    lastPickFilter !== "all" &&
    lastPickFilter !== activeFilter;

  return (
    <View style={styles.wrapper}>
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
                {
                  backgroundColor: isSelected
                    ? colors.primary
                    : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <AppIcon
                name={tile.icon}
                size={26}
                color={isSelected ? colors.onPrimary : colors.primary}
              />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.tileLabel,
                  { color: isSelected ? colors.onPrimary : colors.text },
                ]}
              >
                {tile.label}
              </Text>
              <Text
                style={[
                  typography.caption,
                  {
                    color: isSelected
                      ? colors.onPrimary
                      : colors.textMuted,
                    opacity: isSelected ? 0.9 : 1,
                  },
                ]}
              >
                {counts[tile.id]} ready
              </Text>
            </Pressable>
          );
        })}
      </View>

      {showLastPick ? (
        <Pressable
          onPress={() => handleSelect(lastPickFilter)}
          accessibilityRole="button"
          accessibilityLabel={`Jump to your last pick: ${lastPickFilter}`}
          style={[
            styles.lastPickChip,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.primary,
            },
          ]}
        >
          <AppIcon name="history" size={16} color={colors.primary} />
          <Text
            style={[
              typography.caption,
              styles.lastPickText,
              { color: colors.primary },
            ]}
          >
            Last Pick: {lastPickFilter === "bike" ? "Bike" : "Scooty"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  tilesRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
    minHeight: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tileLabel: {
    marginTop: 2,
    fontWeight: "700",
  },
  lastPickChip: {
    alignSelf: "flex-start",
    minHeight: touchTarget.minIcon - 8,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lastPickText: {
    fontWeight: "700",
  },
});
