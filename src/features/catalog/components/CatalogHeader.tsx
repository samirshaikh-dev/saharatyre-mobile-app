import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { VAPI_HUBS } from "@/constants/hubs";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import type { HubId } from "@/types/tyre";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface CatalogHeaderProps {
  selectedHubId: HubId;
  onToggleHub: () => void;
  onPressVoiceSearch: () => void;
}

export function CatalogHeader({
  selectedHubId,
  onToggleHub,
  onPressVoiceSearch,
}: CatalogHeaderProps) {
  const { colors } = useTheme();
  const hub = VAPI_HUBS[selectedHubId];

  const handleHubPress = () => {
    triggerSelectionHaptic();
    onToggleHub();
  };

  const handleVoicePress = () => {
    triggerSelectionHaptic();
    onPressVoiceSearch();
  };

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View
          style={[
            styles.brandBadge,
            { backgroundColor: colors.primary },
          ]}
        >
          <AppIcon name="tire" size={22} color={colors.onPrimary} />
        </View>
        <View style={styles.brandTextWrap}>
          <Text
            style={[typography.title, styles.brandName, { color: colors.text }]}
            numberOfLines={1}
          >
            SaharaTyre
          </Text>
          <Text
            style={[typography.caption, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            Vapi · 2-Wheeler Tyres
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={handleHubPress}
          accessibilityRole="button"
          accessibilityLabel={`Selected hub ${hub.shortName}. Tap to switch Vapi hub.`}
          style={({ pressed }) => [
            styles.hubPill,
            {
              backgroundColor: pressed ? colors.accentSoft : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <AppIcon name="storefront-outline" size={16} color={colors.primary} />
          <Text
            style={[typography.caption, styles.hubText, { color: colors.text }]}
            numberOfLines={1}
          >
            {hub.shortName}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleVoicePress}
          accessibilityRole="button"
          accessibilityLabel="Voice search tyre size or brand"
          style={({ pressed }) => [
            styles.micButton,
            {
              backgroundColor: pressed ? colors.accentSoft : colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <AppIcon name="microphone-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexShrink: 1,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTextWrap: {
    flexShrink: 1,
  },
  brandName: {
    fontSize: 20,
    lineHeight: 24,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  hubPill: {
    minHeight: touchTarget.minIcon,
    maxWidth: 146,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  hubText: {
    fontWeight: "700",
    flexShrink: 1,
  },
  micButton: {
    width: touchTarget.minIcon,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
