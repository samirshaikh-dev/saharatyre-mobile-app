import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TyreDetailSheet } from "@/components/TyreDetailSheet";
import { AppIcon } from "@/components/ui/AppIcon";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { FloatingBagBar } from "@/features/catalog/components/FloatingBagBar";
import { TyreCard } from "@/features/catalog/components/TyreCard";
import { TyreCardSkeletonList } from "@/features/catalog/components/TyreCardSkeleton";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useTyres } from "@/hooks/useTyres";
import { useInquiry } from "@/store";
import { useTabBarScrollHandler } from "@/store/ScrollTabBarContext";
import {
  motion,
  radius,
  screenPadding,
  spacing,
  tabularNums,
  typography,
} from "@/theme";
import type { Tyre } from "@/types/tyre";
import { hasTyreOffer } from "@/utils/whatsapp";

const ENTRANCE_WINDOW_MS =
  motion.duration.entrance + motion.stagger.maxIndex * motion.stagger.step + 60;

export function OffersScreen() {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const { tyres, loading, refreshing, refresh } = useTyres();
  const { totals, getItem, addTyre, setTyreQuantity, decrementTyre } =
    useInquiry();
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [animateEntrance, setAnimateEntrance] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimateEntrance(false);
    }, ENTRANCE_WINDOW_MS);
    return () => clearTimeout(timer);
  }, []);

  const scrollHandler = useTabBarScrollHandler();

  const offerTyres = useMemo(
    () => tyres.filter((tyre) => hasTyreOffer(tyre)),
    [tyres]
  );

  const handleOpenBag = useCallback(() => {
    router.navigate("/(tabs)/bag");
  }, []);

  const handleBrowseAll = useCallback(() => {
    router.navigate("/(tabs)");
  }, []);

  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);

  const renderOfferItem = useCallback(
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
  const bottomClearance =
    (totals.totalTyres > 0 ? 156 : 92) + insets.bottom;

  return (
    <Screen edges={["top"]}>
      {/* Sticky Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surfaceScrim,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerTextWrap}>
          <Text style={[typography.title, { color: colors.text }]}>
            Vapi Offers
          </Text>
          <Text
            style={[
              typography.caption,
              tabularNums,
              { color: colors.textMuted },
            ]}
          >
            {offerTyres.length}{" "}
            {offerTyres.length === 1 ? "tyre" : "tyres"} with real shop savings
          </Text>
        </View>
        <View
          style={[
            styles.offerIconBadge,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.border,
            },
          ]}
        >
          <AppIcon name="tag-multiple-outline" size={22} color={colors.primary} />
        </View>
      </View>

      <Animated.FlatList
        data={offerTyres}
        keyExtractor={(item) => item.id}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.listContent,
          offerTyres.length === 0 && !loading && styles.emptyContainer,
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
        ListEmptyComponent={
          loading ? (
            <TyreCardSkeletonList count={4} />
          ) : (
            <Animated.View
              entering={
                motionEnabled
                  ? ZoomIn.duration(motion.duration.entrance)
                  : FadeIn.duration(motion.duration.tap)
              }
              style={styles.emptyWrap}
            >
              <View
                style={[
                  styles.illustrationCircle,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.border,
                  },
                ]}
              >
                <AppIcon name="tire" size={56} color={colors.primary} />
                <View
                  style={[
                    styles.illustrationTag,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <AppIcon name="tag-outline" size={22} color={colors.warningText} />
                </View>
              </View>
              <Text
                style={[
                  typography.title,
                  styles.emptyTitle,
                  { color: colors.text },
                ]}
              >
                No special offers right now
              </Text>
              <Text
                style={[
                  typography.body,
                  styles.emptySubtitle,
                  { color: colors.textMuted },
                ]}
              >
                Check back soon for Vapi tyre discounts, or browse all ready
                stock at our daily shop prices.
              </Text>
              <PrimaryButton
                label="Browse All Tyres"
                icon="tire"
                onPress={handleBrowseAll}
                style={styles.browseBtn}
              />
            </Animated.View>
          )
        }
        renderItem={renderOfferItem}
      />

      <FloatingBagBar
        totals={totals}
        onPressReview={handleOpenBag}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: screenPadding.compact,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  offerIconBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.md,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  separator: {
    height: spacing.sm + 2,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.sm + 2,
  },
  illustrationCircle: {
    width: 112,
    height: 112,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
    position: "relative",
  },
  illustrationTag: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 38,
    height: 38,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    textAlign: "center",
  },
  emptySubtitle: {
    textAlign: "center",
    maxWidth: 300,
  },
  browseBtn: {
    marginTop: spacing.sm,
    minWidth: 210,
  },
});
