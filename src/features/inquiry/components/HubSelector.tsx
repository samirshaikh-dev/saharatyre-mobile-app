import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { VAPI_HUB_LIST } from "@/constants/hubs";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import type { HubId } from "@/types/tyre";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface HubSelectorProps {
  selectedHubId: HubId;
  onSelectHub: (hubId: HubId) => void;
}

export function HubSelector({ selectedHubId, onSelectHub }: HubSelectorProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[typography.bodyMedium, styles.heading, { color: colors.text }]}>
        Choose Vapi Shop Hub
      </Text>

      <View style={styles.cards}>
        {VAPI_HUB_LIST.map((hub) => {
          const isSelected = hub.id === selectedHubId;
          return (
            <Pressable
              key={hub.id}
              onPress={() => {
                triggerSelectionHaptic();
                onSelectHub(hub.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${hub.label}, ${hub.address}`}
              style={[
                styles.card,
                {
                  backgroundColor: isSelected
                    ? colors.accentSoft
                    : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.titleRow}>
                  <AppIcon
                    name="storefront-outline"
                    size={20}
                    color={isSelected ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.hubLabel,
                      { color: colors.text },
                    ]}
                  >
                    {hub.label}
                  </Text>
                </View>

                <AppIcon
                  name={
                    isSelected
                      ? "check-circle"
                      : "checkbox-blank-circle-outline"
                  }
                  size={22}
                  color={isSelected ? colors.primary : colors.textMuted}
                />
              </View>

              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {hub.address}
              </Text>
              <Text
                style={[
                  typography.caption,
                  styles.phoneText,
                  { color: isSelected ? colors.primary : colors.text },
                ]}
              >
                WhatsApp: {hub.displayPhone}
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
  heading: {
    fontWeight: "700",
  },
  cards: {
    gap: spacing.sm,
  },
  card: {
    minHeight: touchTarget.primaryCtaHeight,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 4,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
  },
  hubLabel: {
    fontWeight: "700",
  },
  phoneText: {
    fontWeight: "700",
    marginTop: 2,
  },
});
