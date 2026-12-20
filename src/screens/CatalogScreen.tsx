import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TyreDetailSheet } from "@/components/TyreDetailSheet";
import { AppIcon } from "@/components/ui/AppIcon";
import { Screen } from "@/components/ui/Screen";
import { CatalogHeader } from "@/features/catalog/components/CatalogHeader";
import { FloatingBagBar } from "@/features/catalog/components/FloatingBagBar";
import { TyreCard } from "@/features/catalog/components/TyreCard";
import { VehicleFilterBar } from "@/features/catalog/components/VehicleFilterBar";
import { useTheme } from "@/hooks";
import { fetchTyres } from "@/services/tyreApi";
import { useInquiry } from "@/store";
import { radius, screenPadding, spacing, typography } from "@/theme";
import type { Tyre, TyreDataSource, VehicleFilter } from "@/types/tyre";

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
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<VehicleFilter>("all");
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await fetchTyres();
      setTyres(result.tyres);
      setDataSource(result.source);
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
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo<Record<VehicleFilter, number>>(() => {
    let bike = 0;
    let scooty = 0;
    for (const tyre of tyres) {
      if (tyre.vehicleType === "bike") bike += 1;
      if (tyre.vehicleType === "scooty") scooty += 1;
    }
    return { all: tyres.length, bike, scooty };
  }, [tyres]);

  const filteredTyres = useMemo(() => {
    if (activeFilter === "all") return tyres;
    return tyres.filter((tyre) => tyre.vehicleType === activeFilter);
  }, [tyres, activeFilter]);

  const handleSelectFilter = useCallback(
    (filter: VehicleFilter) => {
      setActiveFilter(filter);
      rememberVehicleFilter(filter);
    },
    [rememberVehicleFilter]
  );

  const handleVoiceSearch = useCallback(() => {
    setShowVoiceNotice((prev) => !prev);
  }, []);

  const handleOpenInquiry = useCallback(() => {
    router.push("./inquiry");
  }, []);

  const selectedItem = selectedTyre ? getItem(selectedTyre.id) : undefined;
  const isOfflineCache = dataSource !== "api";

  return (
    <Screen edges={["top"]}>
      <View style={styles.headerWrap}>
        <CatalogHeader onPressVoiceSearch={handleVoiceSearch} />
      </View>

      <FlatList
        data={filteredTyres}
        keyExtractor={(item) => item.id}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: totals.totalTyres > 0 ? 156 : spacing.xl },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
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
                  color={colors.primary}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.voiceNoticeText,
                    { color: colors.text },
                  ]}
                >
                  Voice search (Gujarati / Hindi / English) is coming soon — tap
                  Bike or Scooty below.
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

            {isOfflineCache ? (
              <View
                style={[
                  styles.cachedBanner,
                  {
                    backgroundColor: colors.backgroundSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <AppIcon
                  name="wifi-off"
                  size={15}
                  color={colors.textMuted}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.cachedText,
                    { color: colors.textMuted },
                  ]}
                >
                  Cached Vapi prices · Pull to refresh
                </Text>
              </View>
            ) : null}

            <VehicleFilterBar
              activeFilter={activeFilter}
              lastPickFilter={lastPickFilter}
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
                No tyres in this filter yet
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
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
        }}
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
  headerWrap: {
    paddingHorizontal: screenPadding.compact,
  },
  listContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.xs,
  },
  listHeader: {
    gap: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  cachedBanner: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  cachedText: {
    fontWeight: "600",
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
    height: spacing.md - 4,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
});
