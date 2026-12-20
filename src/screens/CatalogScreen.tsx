import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TyreDetailSheet } from "@/components/TyreDetailSheet";
import { AppIcon } from "@/components/ui/AppIcon";
import { Screen } from "@/components/ui/Screen";
import { env } from "@/config/env";
import { CatalogHeader } from "@/features/catalog/components/CatalogHeader";
import { FloatingBagBar } from "@/features/catalog/components/FloatingBagBar";
import { TyreCard } from "@/features/catalog/components/TyreCard";
import { VehicleFilterBar } from "@/features/catalog/components/VehicleFilterBar";
import { useTheme } from "@/hooks";
import { fetchTyres } from "@/services/tyreApi";
import { useInquiry } from "@/store";
import { radius, screenPadding, spacing, typography } from "@/theme";
import type { Tyre, TyreDataSource, VehicleFilter } from "@/types/tyre";

const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

function getFreshnessLabel(
  dataSource: TyreDataSource,
  cachedAt: string | null
): string | null {
  const isOffline =
    env.apiUrl.trim().length > 0 && dataSource !== "api";

  if (!cachedAt) {
    return isOffline ? "Offline" : null;
  }

  const parsedMs = Date.parse(cachedAt);
  if (!Number.isFinite(parsedMs)) {
    return isOffline ? "Offline" : null;
  }

  const ageMs = Math.max(0, Date.now() - parsedMs);
  const isStale = ageMs >= STALE_THRESHOLD_MS;

  if (!isOffline && !isStale) {
    return null;
  }

  const minutes = Math.floor(ageMs / 60_000);
  if (minutes < 1) return "Offline";
  if (minutes < 60) return `Updated ${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `Updated ${days}d ago`;
}

export function CatalogScreen() {
  const { colors } = useTheme();
  const {
    totals,
    lastPickFilter,
    getItem,
    addTyre,
    setTyreQuantity,
    decrementTyre,
    rememberVehicleFilter,
  } = useInquiry();

  const [tyres, setTyres] = useState<Tyre[]>([]);
  const [dataSource, setDataSource] = useState<TyreDataSource>("seed");
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<VehicleFilter | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showCompactFilters, setShowCompactFilters] = useState(false);
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);

  // Auto-select the customer's last picked vehicle on open (Last Vehicle Memory)
  const activeFilter: VehicleFilter = selectedFilter ?? lastPickFilter ?? "all";

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await fetchTyres();
      setTyres(result.tyres);
      setDataSource(result.source);
      setCachedAt(result.cachedAt);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTyres()
      .then((result) => {
        if (!active) return;
        setTyres(result.tyres);
        setDataSource(result.source);
        setCachedAt(result.cachedAt);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const filteredTyres = useMemo(() => {
    if (activeFilter === "all") return searchFilteredTyres;
    return searchFilteredTyres.filter(
      (tyre) => tyre.vehicleType === activeFilter
    );
  }, [searchFilteredTyres, activeFilter]);

  const handleSelectFilter = useCallback(
    (filter: VehicleFilter) => {
      setSelectedFilter(filter);
      rememberVehicleFilter(filter);
    },
    [rememberVehicleFilter]
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      setShowCompactFilters((prev) => {
        if (!prev && y > 96) return true;
        if (prev && y < 36) return false;
        return prev;
      });
    },
    []
  );

  const handleVoiceSearch = useCallback(() => {
    setShowVoiceNotice((prev) => !prev);
  }, []);

  const handleOpenInquiry = useCallback(() => {
    router.push("./inquiry");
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
  const freshnessLabel = getFreshnessLabel(dataSource, cachedAt);

  return (
    <Screen edges={["top"]}>
      <CatalogHeader
        searchQuery={searchQuery}
        onChangeSearchQuery={setSearchQuery}
        onPressVoiceSearch={handleVoiceSearch}
        freshnessLabel={freshnessLabel}
        showCompactFilters={showCompactFilters}
        activeFilter={activeFilter}
        counts={counts}
        onSelectFilter={handleSelectFilter}
      />

      <FlatList
        data={filteredTyres}
        keyExtractor={(item) => item.id}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: totals.totalTyres > 0 ? 96 : spacing.xl },
        ]}
        ItemSeparatorComponent={renderSeparator}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {showVoiceNotice ? (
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
                <Pressable
                  onPress={() => setShowVoiceNotice(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss voice search notice"
                  hitSlop={8}
                >
                  <AppIcon name="close" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <VehicleFilterBar
              mode="expanded"
              activeFilter={activeFilter}
              counts={counts}
              onSelectFilter={handleSelectFilter}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[typography.body, { color: colors.textMuted }]}>
                Loading Vapi 2W tyres…
              </Text>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <AppIcon name="tire" size={42} color={colors.textMuted} />
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {searchQuery.trim()
                  ? `No tyres matching "${searchQuery.trim()}"`
                  : "No tyres in this filter yet"}
              </Text>
              {searchQuery.trim() ? (
                <Pressable
                  onPress={() => setSearchQuery("")}
                  accessibilityRole="button"
                  style={[
                    styles.clearSearchBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.primaryText, fontWeight: "700" },
                    ]}
                  >
                    Clear search
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        renderItem={renderTyreItem}
      />

      <FloatingBagBar totals={totals} onPressReview={handleOpenInquiry} />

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
  listContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.xs,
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
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  clearSearchBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
