import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { InquiryItemRow } from "@/features/inquiry/components/InquiryItemRow";
import { InquiryScreenSkeleton } from "@/features/inquiry/components/InquiryScreenSkeleton";
import { OrderDetailsSheet } from "@/features/inquiry/components/OrderDetailsSheet";
import { useMotionEnabled, useTheme } from "@/hooks";
import { createIdempotencyKey } from "@/services/api/client";
import { createBagInquiry, validateBagItems } from "@/services/inquiryApi";
import { useInquiry, useShopConfig } from "@/store";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import {
  haptics,
  motion,
  radius,
  screenPadding,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
import type {
  CustomerOrderDetails,
  InquiryItem,
  Tyre,
  VehicleType,
} from "@/types/tyre";
import { safeGoBack } from "@/utils/navigation";
import { formatINR, openWhatsAppInquiry } from "@/utils/whatsapp";

const BAG_VALIDATION_STALE_MS = 5 * 60 * 1000;
const UNDO_TIMEOUT_MS = 5500;

interface UndoState {
  message: string;
  snapshot: InquiryItem[];
}

interface InquiryScreenProps {
  isTabScreen?: boolean;
}

export function InquiryScreen({ isTabScreen = true }: InquiryScreenProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();
  const {
    items,
    totals,
    customerDetails,
    hydrated,
    addTyre,
    decrementTyre,
    updateCustomerDetails,
    rememberVehicleFilter,
    reconcileBagWithValidation,
    restoreItems,
    clearBag,
  } = useInquiry();

  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [validatingBag, setValidatingBag] = useState(false);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [dockHeight, setDockHeight] = useState(104);
  const [handoffSuccess, setHandoffSuccess] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const lastValidatedAtRef = useRef<number>(0);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoState(null);
  }, []);

  const showUndo = useCallback((message: string, snapshot: InquiryItem[]) => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setUndoState({ message, snapshot });
    undoTimerRef.current = setTimeout(() => {
      undoTimerRef.current = null;
      setUndoState(null);
    }, UNDO_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const runBagValidation = useCallback(
    async (currentItems: typeof items): Promise<boolean> => {
      if (currentItems.length === 0) return false;

      const result = await validateBagItems(currentItems);
      lastValidatedAtRef.current = Date.now();
      if (!result) return currentItems.length > 0;

      const hasChanges =
        !result.valid ||
        result.items.some(
          (entry) => !entry.exists || entry.priceChanged || !entry.inStock
        );
      if (hasChanges) {
        reconcileBagWithValidation(result);
      }

      const derivedWarnings = [...result.warnings];
      if (derivedWarnings.length === 0) {
        for (const entry of result.items) {
          if (!entry.exists) {
            derivedWarnings.push("One or more unavailable tyres were removed.");
            break;
          }
          if (!entry.inStock) {
            derivedWarnings.push("Some tyres are currently out of stock.");
            break;
          }
          if (entry.priceChanged) {
            derivedWarnings.push(
              "Prices were updated to the latest Vapi shop rates."
            );
            break;
          }
        }
      }
      setValidationWarnings(derivedWarnings);

      const remainingCount = result.items.filter((entry) => entry.exists).length;
      return remainingCount > 0;
    },
    [reconcileBagWithValidation]
  );

  // Revalidate bag when screen gains focus and last check is > 5 minutes old
  useFocusEffect(
    useCallback(() => {
      if (items.length === 0) return;
      const isStale =
        Date.now() - lastValidatedAtRef.current > BAG_VALIDATION_STALE_MS;
      if (isStale) {
        void runBagValidation(items);
      }
    }, [items, runBagValidation])
  );

  const visibleValidationWarnings =
    items.length > 0 ? validationWarnings : [];

  const dockAnimatedStyle = useAnimatedStyle(() => {
    if (!isTabScreen || !scrollTabBar) {
      return { transform: [{ translateY: 0 }] };
    }
    return {
      transform: [{ translateY: -scrollTabBar.tabBarHeight.value }],
    };
  }, [isTabScreen, scrollTabBar]);

  const handleGoBack = () => {
    if (isTabScreen) {
      router.navigate("/(tabs)");
      return;
    }
    safeGoBack("/(tabs)");
  };

  const handleBrowseVehicle = (vehicle: VehicleType) => {
    rememberVehicleFilter(vehicle);
    if (isTabScreen) {
      router.navigate("/(tabs)");
      return;
    }
    safeGoBack("/(tabs)");
  };

  const handleHelpWhatsApp = () => {
    setHandoffError(null);
    const greeting = encodeURIComponent(
      `Hi ${shopConfig.name} Vapi, I need help choosing the right tyre size.`
    );
    const url = `https://wa.me/${shopConfig.whatsappDigits}?text=${greeting}`;
    void (async () => {
      try {
        await Linking.openURL(url);
      } catch {
        setHandoffError(
          `Could not open WhatsApp. Message or call ${shopConfig.name} Vapi at ${shopConfig.displayPhone}.`
        );
      }
    })();
  };

  const handleDockLayout = (event: LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    if (h > 0 && h !== dockHeight) {
      setDockHeight(h);
    }
  };

  const handleClearBag = () => {
    if (items.length === 0) return;
    const snapshot = [...items];
    haptics.light();
    clearBag();
    showUndo("Bag cleared", snapshot);
  };

  const handleIncrementTyre = useCallback(
    (tyre: Tyre) => {
      dismissUndo();
      addTyre(tyre);
    },
    [addTyre, dismissUndo]
  );

  const handleDecrementTyre = useCallback(
    (tyreId: string) => {
      const target = items.find((entry) => entry.tyre.id === tyreId);
      if (target && target.quantity === 1) {
        const snapshot = [...items];
        decrementTyre(tyreId);
        showUndo(`Removed ${target.tyre.brand} ${target.tyre.model}`, snapshot);
        return;
      }
      decrementTyre(tyreId);
    },
    [decrementTyre, items, showUndo]
  );

  const handleUndo = () => {
    if (!undoState) return;
    haptics.light();
    restoreItems(undoState.snapshot);
    dismissUndo();
  };

  const handleOpenOrderDetails = async () => {
    if (items.length === 0 || handoffSuccess || validatingBag) return;
    setValidatingBag(true);
    try {
      const hasRemainingItems = await runBagValidation(items);
      if (hasRemainingItems) {
        setDetailsSheetOpen(true);
      }
    } finally {
      setValidatingBag(false);
    }
  };

  const handleConfirmOrderDetails = (nextDetails: CustomerOrderDetails) => {
    updateCustomerDetails(nextDetails);
    setDetailsSheetOpen(false);
    if (items.length === 0 || handoffSuccess) return;

    setHandoffError(null);
    haptics.success();
    setHandoffSuccess(true);

    const freeFittingApplied =
      nextDetails.fulfillment === "shop" && totals.qualifiesForFreeFitting;
    const idempotencyKey = createIdempotencyKey();
    const minDelayMs = motionEnabled ? motion.duration.handoff : 0;

    void (async () => {
      const [inquiry] = await Promise.all([
        createBagInquiry({
          items,
          freeFittingAtShop: freeFittingApplied,
          customer: nextDetails,
          allowedServiceAreas: shopConfig.serviceAreas,
          idempotencyKey,
        }),
        minDelayMs > 0
          ? new Promise<void>((resolve) => setTimeout(resolve, minDelayMs))
          : Promise.resolve(),
      ]);

      const opened = await openWhatsAppInquiry({
        items,
        fulfillment: nextDetails.fulfillment,
        area: nextDetails.area,
        address: nextDetails.address,
        name: nextDetails.name,
        paymentMethod: nextDetails.paymentMethod,
        freeFittingAtShop: freeFittingApplied,
        perks: shopConfig.perks,
        shopName: shopConfig.name,
        whatsappDigits: shopConfig.whatsappDigits,
        overrideMessage: inquiry?.whatsappMessage,
      });

      setHandoffSuccess(false);
      if (!opened) {
        setHandoffError(
          `Could not open WhatsApp automatically. Message or call ${shopConfig.name} Vapi at ${shopConfig.displayPhone}.`
        );
      }
    })();
  };

  const tyreCountLabel = `${totals.totalTyres} ${
    totals.totalTyres === 1 ? "tyre" : "tyres"
  }`;

  const showSavingsBreakdown =
    totals.estimatedTotal > 0 &&
    totals.totalSavings > 0 &&
    totals.mrpTotal > totals.estimatedTotal;

  const ctaLabel =
    totals.estimatedTotal > 0
      ? `Send on WhatsApp · ${formatINR(totals.estimatedTotal)}`
      : "Send on WhatsApp";

  const sheetSummaryLabel =
    totals.estimatedTotal > 0
      ? `${tyreCountLabel} · ${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
      : `${tyreCountLabel} · Quote on WhatsApp`;

  const rawFreeFittingThreshold = shopConfig.perks.freeFittingTyreThreshold;
  const freeFittingThreshold =
    typeof rawFreeFittingThreshold === "number" && rawFreeFittingThreshold > 0
      ? rawFreeFittingThreshold
      : 0;

  const tabBarClearance =
    isTabScreen && scrollTabBar && scrollTabBar.tabBarHeightPx > 0
      ? scrollTabBar.tabBarHeightPx
      : insets.bottom;
  const scrollBottomPadding = dockHeight + tabBarClearance + spacing.lg;

  const sectionLayout = motionEnabled
    ? LinearTransition.duration(motion.duration.entrance)
    : undefined;

  return (
    <Screen edges={["top"]}>
      {/* Top Bar */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surfaceScrim,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {!isTabScreen ? (
          <PressableScale
            onPress={handleGoBack}
            accessibilityRole="button"
            accessibilityLabel="Back to tyre catalog"
            style={[
              styles.backButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <AppIcon name="arrow-left" size={22} color={colors.text} />
          </PressableScale>
        ) : null}

        <View
          style={[
            styles.headerTitleWrap,
            !isTabScreen && styles.headerCentered,
          ]}
        >
          <Text
            style={[typography.title, tabularNums, { color: colors.text }]}
            numberOfLines={1}
          >
            {hydrated && items.length > 0
              ? `Your bag (${tyreCountLabel})`
              : "Your bag"}
          </Text>
        </View>

        {hydrated && items.length > 0 ? (
          <PressableScale
            onPress={handleClearBag}
            accessibilityRole="button"
            accessibilityLabel="Clear bag"
            style={styles.clearBagBtn}
          >
            <Text
              style={[
                typography.caption,
                styles.clearBagLabel,
                { color: colors.danger },
              ]}
            >
              Clear
            </Text>
          </PressableScale>
        ) : !isTabScreen ? (
          <View style={styles.headerSpacer} />
        ) : null}
      </View>

      {!hydrated ? (
        <InquiryScreenSkeleton bottomPadding={tabBarClearance + spacing.lg} />
      ) : items.length === 0 ? (
        <View
          style={[
            styles.emptyState,
            { paddingBottom: tabBarClearance + spacing.xxl + spacing.lg },
          ]}
        >
          {/* Bag + Tyre emblem */}
          <View
            accessible={false}
            style={[
              styles.emptyIconCircle,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <AppIcon
              name="shopping-outline"
              size={36}
              color={colors.primaryPressed}
            />
            <View
              style={[
                styles.emptyIconBadge,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                },
              ]}
            >
              <AppIcon name="tire" size={16} color={colors.primaryPressed} />
            </View>
          </View>

          <Text style={[typography.title, { color: colors.text }]}>
            Your bag is empty
          </Text>
          <Text
            style={[
              typography.body,
              styles.emptySubtext,
              { color: colors.textSecondary },
            ]}
          >
            Add a tyre, then send your list on WhatsApp
          </Text>

          <View style={styles.emptyVehicleRow}>
            <PressableScale
              onPress={() => handleBrowseVehicle("bike")}
              haptic="light"
              accessibilityRole="button"
              accessibilityLabel="Browse Bike tyres"
              style={[
                styles.emptyVehicleBtn,
                { backgroundColor: colors.primaryPressed },
              ]}
            >
              <AppIcon name="motorbike" size={22} color={colors.onPrimary} />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.emptyVehicleLabel,
                  { color: colors.onPrimary },
                ]}
              >
                Bike
              </Text>
            </PressableScale>

            <PressableScale
              onPress={() => handleBrowseVehicle("scooty")}
              haptic="light"
              accessibilityRole="button"
              accessibilityLabel="Browse Scooty tyres"
              style={[
                styles.emptyVehicleBtn,
                { backgroundColor: colors.primaryPressed },
              ]}
            >
              <AppIcon name="moped" size={22} color={colors.onPrimary} />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.emptyVehicleLabel,
                  { color: colors.onPrimary },
                ]}
              >
                Scooty
              </Text>
            </PressableScale>
          </View>

          {freeFittingThreshold > 0 ? (
            <View
              style={[
                styles.emptyOfferPill,
                { backgroundColor: colors.backgroundSubtle },
              ]}
            >
              <AppIcon
                name="wrench-outline"
                size={16}
                color={colors.primaryText}
              />
              <Text
                style={[
                  typography.caption,
                  tabularNums,
                  styles.emptyOfferText,
                  { color: colors.textSecondary },
                ]}
              >
                Free fitting on {freeFittingThreshold} tyres
              </Text>
            </View>
          ) : null}

          <PressableScale
            onPress={handleHelpWhatsApp}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel="Need help? WhatsApp us"
            style={styles.emptyHelpLink}
          >
            <AppIcon name="whatsapp" size={18} color={colors.whatsapp} />
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              Need help?{" "}
              <Text
                style={[styles.emptyHelpAction, { color: colors.whatsapp }]}
              >
                WhatsApp us
              </Text>
            </Text>
          </PressableScale>

          {handoffError ? (
            <Text
              style={[
                typography.caption,
                styles.emptyErrorText,
                { color: colors.danger },
              ]}
            >
              {handoffError}
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: scrollBottomPadding },
            ]}
          >
            {/* Unified Tyre Items Card + Inline "Add more tyres" link */}
            <Animated.View
              layout={sectionLayout}
              style={[
                styles.itemsCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {items.map((item) => (
                <InquiryItemRow
                  key={item.tyre.id}
                  item={item}
                  showDivider
                  onIncrement={handleIncrementTyre}
                  onDecrement={handleDecrementTyre}
                />
              ))}

              <PressableScale
                onPress={handleGoBack}
                accessibilityRole="button"
                accessibilityLabel="Add more tyres"
                style={styles.addMoreLink}
              >
                <AppIcon name="plus" size={18} color={colors.primaryText} />
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.addMoreLabel,
                    { color: colors.primaryText },
                  ]}
                >
                  Add more tyres
                </Text>
              </PressableScale>
            </Animated.View>

            {/* Simplified 3-Row Total Card */}
            <Animated.View
              layout={sectionLayout}
              style={[
                styles.totalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {showSavingsBreakdown ? (
                <>
                  <View style={styles.summaryRow}>
                    <Text
                      style={[
                        typography.body,
                        { color: colors.textSecondary },
                      ]}
                    >
                      MRP
                    </Text>
                    <Text
                      style={[
                        typography.body,
                        tabularNums,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatINR(totals.mrpTotal)}
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text
                      style={[
                        typography.body,
                        styles.savingsText,
                        { color: colors.success },
                      ]}
                    >
                      You save
                    </Text>
                    <Text
                      style={[
                        typography.body,
                        tabularNums,
                        styles.savingsText,
                        { color: colors.success },
                      ]}
                    >
                      {"\u2212"}
                      {formatINR(totals.totalSavings)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.summaryDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                </>
              ) : null}

              <View style={styles.summaryRow}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.totalLabel,
                    { color: colors.text },
                  ]}
                >
                  Total
                </Text>
                <Text
                  style={[
                    typography.priceCard,
                    tabularNums,
                    { color: colors.text },
                  ]}
                >
                  {totals.estimatedTotal > 0
                    ? `${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
                    : "Quote on WhatsApp"}
                </Text>
              </View>
            </Animated.View>

            {visibleValidationWarnings.length > 0 ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.warning,
                  },
                ]}
              >
                <AppIcon
                  name="information-outline"
                  size={20}
                  color={colors.warning}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.errorText,
                    { color: colors.text },
                  ]}
                >
                  {visibleValidationWarnings.join(" ")}
                </Text>
              </View>
            ) : null}

            {handoffError ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <AppIcon
                  name="alert-circle-outline"
                  size={20}
                  color={colors.danger}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.errorText,
                    { color: colors.danger },
                  ]}
                >
                  {handoffError}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Docked Primary WhatsApp CTA with Quiet One-Line Helper Above */}
          <Animated.View
            onLayout={handleDockLayout}
            style={[
              styles.bottomDock,
              dockAnimatedStyle,
              {
                backgroundColor: colors.surfaceScrim,
                borderTopColor: colors.border,
                paddingBottom: isTabScreen
                  ? spacing.sm + 4
                  : Math.max(insets.bottom, spacing.md),
              },
            ]}
          >
            <Animated.Text
              entering={
                motionEnabled ? FadeIn.duration(motion.duration.tap) : undefined
              }
              style={[styles.quietHelperText, { color: colors.textMuted }]}
            >
              {shopConfig.copy.bagPaymentNote}
            </Animated.Text>

            <PrimaryButton
              variant="whatsapp"
              disabled={handoffSuccess || validatingBag}
              icon={handoffSuccess ? "check-circle" : "whatsapp"}
              label={
                handoffSuccess
                  ? "Opening WhatsApp…"
                  : validatingBag
                    ? "Checking latest prices…"
                    : ctaLabel
              }
              onPress={() => void handleOpenOrderDetails()}
            />
          </Animated.View>

          {/* Address & Payment Bottom Sheet */}
          <OrderDetailsSheet
            visible={detailsSheetOpen}
            initialDetails={customerDetails}
            tyreCountLabel={tyreCountLabel}
            qualifiesForFreeFitting={totals.qualifiesForFreeFitting}
            summaryLabel={sheetSummaryLabel}
            ctaLabel={ctaLabel}
            onClose={() => setDetailsSheetOpen(false)}
            onConfirm={handleConfirmOrderDetails}
          />

          {/* Brief Green Check Confirmation before opening wa.me */}
          {handoffSuccess ? (
            <Animated.View
              pointerEvents="none"
              entering={FadeIn.duration(motion.duration.tap)}
              exiting={FadeOut.duration(motion.duration.tap)}
              style={styles.handoffPillWrap}
            >
              <View
                style={[
                  styles.handoffPill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.whatsapp,
                  },
                ]}
              >
                <AppIcon
                  name="check-circle"
                  size={22}
                  color={colors.whatsapp}
                />
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  Opening WhatsApp…
                </Text>
              </View>
            </Animated.View>
          ) : null}
        </>
      )}

      {/* Undo Snackbar (visible even after clearing the bag or removing the last tyre) */}
      {undoState ? (
        <Animated.View
          entering={
            motionEnabled ? FadeIn.duration(motion.duration.tap) : undefined
          }
          exiting={
            motionEnabled ? FadeOut.duration(motion.duration.tap) : undefined
          }
          accessibilityLiveRegion="polite"
          style={[
            styles.undoWrap,
            dockAnimatedStyle,
            {
              bottom:
                items.length > 0
                  ? dockHeight + spacing.sm
                  : isTabScreen
                    ? spacing.md
                    : Math.max(insets.bottom, spacing.md),
            },
          ]}
        >
          <View
            style={[
              styles.undoBar,
              {
                backgroundColor: colors.text,
                shadowColor: colors.neumorphicShadow,
              },
            ]}
          >
            <Text
              style={[
                typography.body,
                styles.undoMessage,
                { color: colors.onPrimary },
              ]}
              numberOfLines={1}
            >
              {undoState.message}
            </Text>
            <PressableScale
              onPress={handleUndo}
              accessibilityRole="button"
              accessibilityLabel="Undo"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[
                styles.undoBtn,
                { backgroundColor: colors.surface },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  styles.undoBtnLabel,
                  { color: colors.primaryText },
                ]}
              >
                Undo
              </Text>
            </PressableScale>
          </View>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: screenPadding.compact,
    paddingVertical: spacing.sm,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    width: touchTarget.minIcon,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerCentered: {
    alignItems: "center",
  },
  headerSpacer: {
    width: touchTarget.minIcon,
  },
  clearBagBtn: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  clearBagLabel: {
    fontWeight: "700",
    fontSize: 15,
  },
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
  },
  itemsCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  addMoreLink: {
    minHeight: touchTarget.minIcon,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  addMoreLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  totalCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  savingsText: {
    fontWeight: "600",
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  totalLabel: {
    fontWeight: "700",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontWeight: "600",
  },
  bottomDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.sm + 2,
    gap: spacing.xs + 2,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  quietHelperText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "500",
    textAlign: "center",
  },
  handoffPillWrap: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  handoffPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
    elevation: 6,
  },
  undoWrap: {
    position: "absolute",
    left: screenPadding.compact,
    right: screenPadding.compact,
    zIndex: 15,
  },
  undoBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm + 4,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  undoMessage: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  undoBtn: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  undoBtnLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.sm + 2,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    position: "relative",
  },
  emptyIconBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  emptySubtext: {
    textAlign: "center",
    maxWidth: 260,
  },
  emptyVehicleRow: {
    flexDirection: "row",
    gap: spacing.sm + 4,
    width: "100%",
    maxWidth: 320,
    marginTop: spacing.sm,
  },
  emptyVehicleBtn: {
    flex: 1,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  emptyVehicleLabel: {
    fontWeight: "700",
    fontSize: 16,
  },
  emptyOfferPill: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  emptyOfferText: {
    fontWeight: "600",
    fontSize: 13.5,
  },
  emptyHelpLink: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  emptyHelpAction: {
    fontWeight: "700",
  },
  emptyErrorText: {
    textAlign: "center",
    maxWidth: 280,
  },
});
