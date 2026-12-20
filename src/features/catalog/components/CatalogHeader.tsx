import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface CatalogHeaderProps {
  onPressVoiceSearch: () => void;
}

export function CatalogHeader({ onPressVoiceSearch }: CatalogHeaderProps) {
  const { colors } = useTheme();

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
            { backgroundColor: "#FFFFFF", borderColor: colors.border },
          ]}
        >
          <Image
            source={logoSource}
            style={styles.brandLogo}
            contentFit="contain"
            accessibilityLabel="SaharaTyre logo"
          />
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
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
  brandTextWrap: {
    flexShrink: 1,
  },
  brandName: {
    fontSize: 20,
    lineHeight: 24,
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
