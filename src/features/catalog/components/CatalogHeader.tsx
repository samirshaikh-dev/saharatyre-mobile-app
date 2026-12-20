import { Image } from "expo-image";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { VehicleFilterBar } from "@/features/catalog/components/VehicleFilterBar";
import { useTheme } from "@/hooks";
import { radius, screenPadding, spacing, typography } from "@/theme";
import type { VehicleFilter } from "@/types/tyre";
import { triggerSelectionHaptic } from "@/utils/haptics";

interface CatalogHeaderProps {
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onPressVoiceSearch: () => void;
  freshnessLabel: string | null;
  showCompactFilters: boolean;
  activeFilter: VehicleFilter;
  counts: Record<VehicleFilter, number>;
  onSelectFilter: (filter: VehicleFilter) => void;
}

export function CatalogHeader({
  searchQuery,
  onChangeSearchQuery,
  onPressVoiceSearch,
  freshnessLabel,
  showCompactFilters,
  activeFilter,
  counts,
  onSelectFilter,
}: CatalogHeaderProps) {
  const { colors } = useTheme();

  const handleVoicePress = () => {
    triggerSelectionHaptic();
    onPressVoiceSearch();
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surfaceScrim,
          borderBottomColor: showCompactFilters ? colors.border : "transparent",
        },
      ]}
    >
      {/* Brand Row */}
      <View style={styles.brandRow}>
        <View style={styles.brandLeft}>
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
              style={[
                typography.title,
                styles.brandName,
                { color: colors.text },
              ]}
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

        {freshnessLabel ? (
          <View style={styles.freshnessWrap}>
            <AppIcon name="clock-outline" size={13} color={colors.textMuted} />
            <Text
              style={[styles.freshnessText, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {freshnessLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Full Search Bar with Embedded Neumorphic Mic */}
      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <AppIcon name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={onChangeSearchQuery}
          placeholder="Search size or brand"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Search tyre size, brand, or vehicle model"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => onChangeSearchQuery("")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={styles.clearBtn}
          >
            <AppIcon name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={handleVoicePress}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Voice search tyre size or brand"
          style={({ pressed }) => [
            styles.micButton,
            {
              backgroundColor: pressed
                ? colors.accentSoft
                : colors.backgroundSubtle,
              borderColor: colors.border,
              shadowColor: colors.neumorphicShadow,
            },
          ]}
        >
          <AppIcon
            name="microphone-outline"
            size={20}
            color={colors.primaryText}
          />
        </Pressable>
      </View>

      {/* Collapsed Slim Vehicle Chip Row when scrolled */}
      {showCompactFilters ? (
        <View style={styles.compactFilterWrap}>
          <VehicleFilterBar
            mode="compact"
            activeFilter={activeFilter}
            counts={counts}
            onSelectFilter={onSelectFilter}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.xs + 2,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm + 2,
    borderBottomWidth: 1,
    zIndex: 10,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexShrink: 1,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md - 4,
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
    fontSize: 19,
    lineHeight: 22,
  },
  freshnessWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  freshnessText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  searchBar: {
    height: 48,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 0,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as Record<string, string>,
    }),
  },
  clearBtn: {
    padding: 4,
  },
  micButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow:
          "0 2px 5px rgba(42, 33, 27, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.65)",
      },
    }),
  },
  compactFilterWrap: {
    paddingTop: 2,
  },
});
