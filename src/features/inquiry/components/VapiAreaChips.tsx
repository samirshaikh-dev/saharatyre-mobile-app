import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { VAPI_AREAS } from "@/constants/shop";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import type { VapiArea } from "@/types/tyre";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface VapiAreaChipsProps {
  selectedArea: VapiArea | null;
  onSelectArea: (area: VapiArea | null) => void;
}

export function VapiAreaChips({
  selectedArea,
  onSelectArea,
}: VapiAreaChipsProps) {
  const { colors } = useTheme();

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
        {VAPI_AREAS.map((area) => {
          const isSelected = selectedArea === area;
          return (
            <Pressable
              key={area}
              onPress={() => {
                triggerSelectionHaptic();
                onSelectArea(isSelected ? null : area);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Vapi area ${area}`}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? colors.primary
                    : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.bodyMedium,
                  styles.chipLabel,
                  { color: isSelected ? colors.onPrimary : colors.text },
                ]}
              >
                {area}
              </Text>
            </Pressable>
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
