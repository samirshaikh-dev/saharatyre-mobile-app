import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TyreDetailSheet } from "@/components/TyreDetailSheet";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { CatalogHeader } from "@/features/catalog/components/CatalogHeader";
import { FloatingBagBar } from "@/features/catalog/components/FloatingBagBar";
import { TyreCard } from "@/features/catalog/components/TyreCard";
import { TyreCardSkeletonList } from "@/features/catalog/components/TyreCardSkeleton";
import { useTheme, useTyres } from "@/hooks";
import { useInquiry } from "@/store";
import {
  useOptionalScrollTabBar,
  useTabBarScrollHandler,
} from "@/store/ScrollTabBarContext";
import { radius, screenPadding, spacing, typography } from "@/theme";
import type { Tyre, VehicleFilter } from "@/types/tyre";

export function CatalogScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();
  const {
    totals,
    lastPickFilter,
    getItem,
    addTyre,
    setTyreQuantity,
    decrementTyre,
    rememberVehicleFilter,
  } = useInquiry();

  const { tyres, error, loading, refreshing, refresh } = useTyres();
  const [selectedFilter, setSelectedFilter] = useState<VehicleFilter | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(192);
  const [bagBarHeight, setBagBarHeight] = useState(0);

  // Auto-select the customer's last picked vehicle on open (Last Vehicle Memory)
  const rawFilter = selectedFilter ?? lastPickFilter;
  const activeFilter: VehicleFilter =
    rawFilter === "bike" || rawFilter === "scooty" ? rawFilter : "bike";

  const searchFilteredTyres = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tyres;
    return tyres.filter((tyre) => {
      const haystack = [
        tyre.size,
        tyre.brand,
        tyre.model,
        tyre.popularFitment ?? "",
        tyre.condition,
        tyre.tubeless ? "tubeless" : "tube",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tyres, searchQuery]);

  const counts = useMemo<Record<VehicleFilter, number>>(() => {
    let bike = 0;
    let scooty = 0;
    for (const tyre of searchFilteredTyres) {
      if (tyre.vehicleType === "bike") bike += 1;
      if (tyre.vehicleType === "scooty") scooty += 1;
    }
    return { all: searchFilteredTyres.length, bike, scooty };
  }, [searchFilteredTyres]);

  const filteredTyres = useMemo(
    () =>
      searchFilteredTyres.filter((tyre) => tyre.vehicleType === activeFilter),
    [searchFilteredTyres, activeFilter]
  );

  const handleSelectFilter = useCallback(
    (filter: VehicleFilter) => {
      setSelectedFilter(filter);
      rememberVehicleFilter(filter);
    },
    [rememberVehicleFilter]
  );

  const scrollHandler = useTabBarScrollHandler();

  const handleVoiceSearch = useCallback(() => {
    setShowVoiceNotice((prev) => !prev);
  }, []);

  const handleOpenInquiry = useCallback(() => {
    router.navigate("/(tabs)/bag");
  }, []);

  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);

  const renderTyreItem = useCallback(
    ({ item }: { item: Tyre }) => {
      const bagEntry = getItem(item.id);
      return (
        <TyreCard
          tyre={item}
          quantity={bagEntry?.quantity ?? 0}
          onPressDetails={setSelectedTyre}
          onAdd={addTyre}
          onDecrement={decrementTyre}
        />
      );
    },
    [getItem, addTyre, decrementTyre]
  );

  const selectedItem = selectedTyre ? getItem(selectedTyre.id) : undefined;
  const tabBarClearance =
    scrollTabBar && scrollTabBar.tabBarHeightPx > 0
      ? scrollTabBar.tabBarHeightPx
      : insets.bottom;
  const bottomClearance =
    tabBarClearance +
    (totals.totalTyres > 0 ? bagBarHeight : 0) +
    spacing.lg;

  return (
    <Screen edges={["top"]}>
      <View style={styles.bodyWrap}>
        <CatalogHeader
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          onPressVoiceSearch={handleVoiceSearch}
          isVoiceActive={showVoiceNotice}
          activeFilter={activeFilter}
          counts={counts}
          onSelectFilter={handleSelectFilter}
          onHeightChange={setHeaderHeight}
        />

        <Animated.FlatList
          data={filteredTyres}
          keyExtractor={(item) => item.id}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingTop: headerHeight + spacing.sm,
              paddingBottom: bottomClearance,
            },
          ]}
          ItemSeparatorComponent={renderSeparator}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
              progressViewOffset={headerHeight}
            />
          }
          ListHeaderComponent={
            showVoiceNotice ? (
              <View style={styles.listHeader}>
                <View
                  style={[
                    styles.voiceNotice,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <AppIcon
                    name="microphone-outline"
                    size={18}
                    color={colors.primaryText}
                  />
                  <Text
                    style={[
                      typography.caption,
                      styles.voiceNoticeText,
                      { color: colors.text },
                    ]}
                  >
                    Voice search (Gujarati / Hindi / English) is coming soon —
                    type a size or brand above.
                  </Text>
                  <PressableScale
                    onPress={() => setShowVoiceNotice(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss voice search notice"
                    hitSlop={8}
                  >
                    <AppIcon name="close" size={18} color={colors.textMuted} />
                  </PressableScale>
                </View>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            loading || (refreshing && tyres.length === 0) ? (
              <TyreCardSkeletonList count={5} />
            ) : error && tyres.length === 0 ? (
              <View
                style={[
                  styles.stateCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.stateIconCircle,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <AppIcon
                    name="wifi-off"
                    size={28}
                    color={colors.danger}
                  />
                </View>
                <Text
                  style={[
                    typography.title,
                    styles.stateTitle,
                    { color: colors.text },
                  ]}
                >
                  Couldn&apos;t load tyres
                </Text>
                <Text
                  style={[
                    typography.body,
                    styles.stateSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {error}
                </Text>
                <PressableScale
                  onPress={() => void refresh()}
                  accessibilityRole="button"
                  accessibilityLabel="Try loading tyres again"
                  style={[
                    styles.stateActionBtn,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <AppIcon name="refresh" size={18} color={colors.onPrimary} />
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.onPrimary, fontWeight: "700" },
                    ]}
                  >
                    Try again
                  </Text>
                </PressableScale>
              </View>
            ) : (
              <View
                style={[
                  styles.stateCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.stateIconCircle,
                    { backgroundColor: colors.backgroundSubtle },
                  ]}
                >
                  <AppIcon
                    name={searchQuery.trim() ? "magnify" : "tire"}
                    size={28}
                    color={colors.textMuted}
                  />
                </View>
                <Text
                  style={[
                    typography.title,
                    styles.stateTitle,
                    { color: colors.text },
                  ]}
                >
                  {searchQuery.trim()
                    ? "No matching tyres"
                    : "No data available"}
                </Text>
                <Text
                  style={[
                    typography.body,
                    styles.stateSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {searchQuery.trim()
                    ? `We couldn't find any tyres for "${searchQuery.trim()}". Try another size or brand.`
                    : tyres.length === 0
                      ? "No tyres are listed right now. Pull down to refresh or check back soon."
                      : `No ${activeFilter === "bike" ? "Bike" : "Scooty"} tyres available right now.`}
                </Text>
                {searchQuery.trim() ? (
                  <PressableScale
                    onPress={() => setSearchQuery("")}
                    accessibilityRole="button"
                    style={[
                      styles.clearSearchBtn,
                      {
                        backgroundColor: colors.backgroundSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodyMedium,
                        { color: colors.primaryText, fontWeight: "700" },
                      ]}
                    >
                      Clear search
                    </Text>
                  </PressableScale>
                ) : (
                  <PressableScale
                    onPress={() => void refresh()}
                    accessibilityRole="button"
                    accessibilityLabel="Refresh tyres"
                    style={[
                      styles.clearSearchBtn,
                      {
                        backgroundColor: colors.backgroundSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <AppIcon
                      name="refresh"
                      size={18}
                      color={colors.primaryText}
                    />
                    <Text
                      style={[
                        typography.bodyMedium,
                        { color: colors.primaryText, fontWeight: "700" },
                      ]}
                    >
                      Refresh
                    </Text>
                  </PressableScale>
                )}
              </View>
            )
          }
          renderItem={renderTyreItem}
        />
      </View>

      <FloatingBagBar
        totals={totals}
        onPressReview={handleOpenInquiry}
        withSafeAreaBottom={false}
        onHeightChange={setBagBarHeight}
      />

      <TyreDetailSheet
        tyre={selectedTyre}
        quantity={selectedItem?.quantity ?? 0}
        includeFitting={selectedItem?.includeFitting ?? false}
        qualifiesForFreeFitting={totals.qualifiesForFreeFitting}
        onClose={() => setSelectedTyre(null)}
        onUpdateItem={setTyreQuantity}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bodyWrap: {
    flex: 1,
    position: "relative",
  },
  listContent: {
    paddingHorizontal: screenPadding.compact,
  },
  listHeader: {
    gap: spacing.sm + 2,
    marginBottom: spacing.sm + 4,
  },
  voiceNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  voiceNoticeText: {
    flex: 1,
    fontWeight: "600",
  },
  separator: {
    height: spacing.sm + 2,
  },
  stateCard: {
    marginTop: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  stateIconCircle: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  stateTitle: {
    textAlign: "center",
  },
  stateSubtitle: {
    textAlign: "center",
  },
  stateActionBtn: {
    marginTop: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
  clearSearchBtn: {
    marginTop: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
});
