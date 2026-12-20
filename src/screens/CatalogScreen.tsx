import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TyreDetailSheet } from "@/components/TyreDetailSheet";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { env } from "@/config/env";
import { CatalogHeader } from "@/features/catalog/components/CatalogHeader";
import { FloatingBagBar } from "@/features/catalog/components/FloatingBagBar";
import { TyreCard } from "@/features/catalog/components/TyreCard";
import { TyreCardSkeletonList } from "@/features/catalog/components/TyreCardSkeleton";
import { VehicleFilterBar } from "@/features/catalog/components/VehicleFilterBar";
import { useMotionEnabled, useTheme, useTyres } from "@/hooks";
import { useInquiry } from "@/store";
import { useTabBarScrollHandler } from "@/store/ScrollTabBarContext";
import { motion, radius, screenPadding, spacing, typography } from "@/theme";
import type { Tyre, TyreDataSource, VehicleFilter } from "@/types/tyre";

const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes
const ENTRANCE_WINDOW_MS =
  motion.duration.entrance + motion.stagger.maxIndex * motion.stagger.step + 60;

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
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const {
    totals,
    lastPickFilter,
    getItem,
    addTyre,
    setTyreQuantity,
    decrementTyre,
    rememberVehicleFilter,
  } = useInquiry();

  const { tyres, dataSource, cachedAt, loading, refreshing, refresh } =
    useTyres();
  const [selectedFilter, setSelectedFilter] = useState<VehicleFilter | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showCompactFilters, setShowCompactFilters] = useState(false);
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [showVoiceNotice, setShowVoiceNotice] = useState(false);
  const [animateEntrance, setAnimateEntrance] = useState(true);

  const scrollY = useSharedValue(0);
  const listOpacity = useSharedValue(1);
  const prevFilterRef = useRef<VehicleFilter | null>(null);

  // Auto-select the customer's last picked vehicle on open (Last Vehicle Memory)
  const activeFilter: VehicleFilter = selectedFilter ?? lastPickFilter ?? "all";

  // Allow capped entrance stagger only on first mount and filter changes, never on scroll.
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimateEntrance(false);
    }, ENTRANCE_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [activeFilter]);

  useEffect(() => {
    if (prevFilterRef.current === null) {
      prevFilterRef.current = activeFilter;
      return;
    }
    if (prevFilterRef.current === activeFilter) return;
    prevFilterRef.current = activeFilter;

    if (motionEnabled) {
      listOpacity.set(0.45);
      listOpacity.set(withTiming(1, { duration: motion.duration.tap }));
    }
  }, [activeFilter, motionEnabled, listOpacity]);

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
      setAnimateEntrance(true);
      setSelectedFilter(filter);
      rememberVehicleFilter(filter);
    },
    [rememberVehicleFilter]
  );

  const scrollHandler = useTabBarScrollHandler({
    scrollY,
    compactThreshold: {
      showAt: 96,
      hideAt: 36,
      onChange: setShowCompactFilters,
    },
  });

  const expandedTilesAnimStyle = useAnimatedStyle(() => {
    if (!motionEnabled) {
      return { opacity: 1, transform: [{ scale: 1 }] };
    }
    const opacity = interpolate(
      scrollY.value,
      [20, 96],
      [1, 0],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollY.value,
      [20, 96],
      [1, 0.96],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  }, [motionEnabled]);

  const listAnimatedStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
  }));

  const handleVoiceSearch = useCallback(() => {
    setShowVoiceNotice((prev) => !prev);
  }, []);

  const handleOpenInquiry = useCallback(() => {
    router.navigate("/(tabs)/bag");
  }, []);

  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);

  const renderTyreItem = useCallback(
    ({ item, index }: { item: Tyre; index: number }) => {
      const bagEntry = getItem(item.id);
      return (
        <TyreCard
          tyre={item}
          quantity={bagEntry?.quantity ?? 0}
          index={index}
          animateEntrance={animateEntrance}
          onPressDetails={setSelectedTyre}
          onAdd={addTyre}
          onDecrement={decrementTyre}
        />
      );
    },
    [getItem, addTyre, decrementTyre, animateEntrance]
  );

  const selectedItem = selectedTyre ? getItem(selectedTyre.id) : undefined;
  const freshnessLabel = getFreshnessLabel(dataSource, cachedAt);
  const bottomClearance =
    (totals.totalTyres > 0 ? 156 : 92) + insets.bottom;

  return (
    <Screen edges={["top"]}>
      <CatalogHeader
        searchQuery={searchQuery}
        onChangeSearchQuery={setSearchQuery}
        onPressVoiceSearch={handleVoiceSearch}
        isVoiceActive={showVoiceNotice}
        freshnessLabel={freshnessLabel}
        showCompactFilters={showCompactFilters}
        activeFilter={activeFilter}
        counts={counts}
        onSelectFilter={handleSelectFilter}
      />

      <Animated.View style={[styles.listWrap, listAnimatedStyle]}>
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
            { paddingBottom: bottomClearance },
          ]}
          ItemSeparatorComponent={renderSeparator}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {showVoiceNotice ? (
                <Animated.View
                  entering={FadeIn.duration(motion.duration.tap)}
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
                </Animated.View>
              ) : null}

              <Animated.View style={expandedTilesAnimStyle}>
                <VehicleFilterBar
                  mode="expanded"
                  activeFilter={activeFilter}
                  counts={counts}
                  onSelectFilter={handleSelectFilter}
                />
              </Animated.View>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <TyreCardSkeletonList count={5} />
            ) : (
              <Animated.View
                entering={
                  motionEnabled
                    ? ZoomIn.duration(motion.duration.entrance)
                    : FadeIn.duration(motion.duration.tap)
                }
                style={styles.emptyWrap}
              >
                <AppIcon name="tire" size={42} color={colors.textMuted} />
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  {searchQuery.trim()
                    ? `No tyres matching "${searchQuery.trim()}"`
                    : "No tyres in this filter yet"}
                </Text>
                {searchQuery.trim() ? (
                  <PressableScale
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
                  </PressableScale>
                ) : null}
              </Animated.View>
            )
          }
          renderItem={renderTyreItem}
        />
      </Animated.View>

      <FloatingBagBar
        totals={totals}
        onPressReview={handleOpenInquiry}
        withSafeAreaBottom={false}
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
  listWrap: {
    flex: 1,
  },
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
