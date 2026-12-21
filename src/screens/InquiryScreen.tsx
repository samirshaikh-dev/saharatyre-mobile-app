import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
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
import { StatusPill } from "@/components/ui/StatusPill";
import {
  BAG_PAYMENT_NOTE,
  FREE_FITTING_TYRE_THRESHOLD,
  INQUIRY_DISPLAY_PHONE,
} from "@/constants/shop";
import { InquiryItemRow } from "@/features/inquiry/components/InquiryItemRow";
import { OrderDetailsSheet } from "@/features/inquiry/components/OrderDetailsSheet";
import { PerkProgressBar } from "@/features/inquiry/components/PerkProgressBar";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useInquiry } from "@/store";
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
import type { CustomerOrderDetails } from "@/types/tyre";
import { safeGoBack } from "@/utils/navigation";
import { formatINR, openWhatsAppInquiry } from "@/utils/whatsapp";

interface InquiryScreenProps {
  isTabScreen?: boolean;
}

export function InquiryScreen({ isTabScreen = true }: InquiryScreenProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();
  const {
    items,
    totals,
    customerDetails,
    freeFittingEnabled,
    addTyre,
    decrementTyre,
    setFreeFittingEnabled,
    updateCustomerDetails,
    clearBag,
  } = useInquiry();

  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [dockHeight, setDockHeight] = useState(104);
  const [handoffSuccess, setHandoffSuccess] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (handoffTimerRef.current) {
        clearTimeout(handoffTimerRef.current);
      }
    };
  }, []);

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

  const handleDockLayout = (event: LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    if (h > 0 && h !== dockHeight) {
      setDockHeight(h);
    }
  };

  const handleConfirmClearBag = () => {
    if (items.length === 0) return;

    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        window.confirm("Remove all tyres from your bag?")
      ) {
        clearBag();
      }
      return;
    }

    Alert.alert("Clear bag?", "Remove all tyres from your bag?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear bag", style: "destructive", onPress: clearBag },
    ]);
  };

  const handleConfirmOrderDetails = (nextDetails: CustomerOrderDetails) => {
    updateCustomerDetails(nextDetails);
    setDetailsSheetOpen(false);
    if (items.length === 0 || handoffSuccess) return;

    setHandoffError(null);
    haptics.success();
    setHandoffSuccess(true);

    const delayMs = motionEnabled ? motion.duration.handoff : 0;
    handoffTimerRef.current = setTimeout(() => {
      handoffTimerRef.current = null;
      void openWhatsAppInquiry({
        items,
        area: nextDetails.area,
        address: nextDetails.address,
        name: nextDetails.name,
        paymentMethod: nextDetails.paymentMethod,
        freeFittingAtShop:
          totals.qualifiesForFreeFitting && freeFittingEnabled,
      }).then((opened) => {
        setHandoffSuccess(false);
        if (!opened) {
          setHandoffError(
            `Could not open WhatsApp automatically. Message or call SaharaTyre Vapi at ${INQUIRY_DISPLAY_PHONE}.`
          );
        }
      });
    }, delayMs);
  };

  const isFreeFittingActive =
    totals.qualifiesForFreeFitting && freeFittingEnabled;
  const remainingForFreeFitting = Math.max(
    0,
    FREE_FITTING_TYRE_THRESHOLD - totals.totalTyres
  );

  const tyreCountLabel = `${totals.totalTyres} ${
    totals.totalTyres === 1 ? "tyre" : "tyres"
  }`;

  const ctaLabel =
    totals.estimatedTotal > 0
      ? `Send on WhatsApp · ${formatINR(totals.estimatedTotal)}`
      : "Send on WhatsApp";

  const sheetSummaryLabel =
    totals.estimatedTotal > 0
      ? `${tyreCountLabel} · ${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
      : `${tyreCountLabel} · Quote on WhatsApp`;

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
            styles.headerCenter,
            isTabScreen && styles.headerLeftAligned,
          ]}
        >
          <Text style={[typography.title, { color: colors.text }]}>
            Your Bag
          </Text>
          <Text
            style={[
              typography.caption,
              tabularNums,
              { color: colors.textSecondary },
            ]}
          >
            {tyreCountLabel} selected
          </Text>
        </View>

        {items.length > 0 ? (
          <PressableScale
            onPress={handleConfirmClearBag}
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
              Clear bag
            </Text>
          </PressableScale>
        ) : !isTabScreen ? (
          <View style={styles.headerSpacer} />
        ) : null}
      </View>

      {items.length === 0 ? (
        <View
          style={[
            styles.emptyState,
            { paddingBottom: tabBarClearance + spacing.lg },
          ]}
        >
          <AppIcon name="tire" size={56} color={colors.textMuted} />
          <Text style={[typography.title, { color: colors.text }]}>
            No tyres selected yet
          </Text>
          <Text
            style={[
              typography.body,
              styles.emptySubtext,
              { color: colors.textSecondary },
            ]}
          >
            Tap + Add on any Bike or Scooty tyre to build your Vapi order.
          </Text>
          <PrimaryButton
            label="Browse 2W Tyres"
            onPress={handleGoBack}
            style={styles.browseBtn}
          />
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
            {/* Selected Tyres List + Add More Tyres */}
            <Animated.View layout={sectionLayout} style={styles.section}>
              {items.map((item) => (
                <InquiryItemRow
                  key={item.tyre.id}
                  item={item}
                  onIncrement={addTyre}
                  onDecrement={decrementTyre}
                />
              ))}

              <PressableScale
                onPress={handleGoBack}
                accessibilityRole="button"
                accessibilityLabel="Add more tyres"
                style={[
                  styles.addMoreRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.addMoreLeft}>
                  <AppIcon name="plus" size={20} color={colors.primaryText} />
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.addMoreLabel,
                      { color: colors.primaryText },
                    ]}
                  >
                    Add more tyres
                  </Text>
                </View>
                <AppIcon
                  name="chevron-right"
                  size={20}
                  color={colors.primaryText}
                />
              </PressableScale>
            </Animated.View>

            {/* Compact Order-Level Free Fitting Switch Card */}
            <Animated.View
              layout={sectionLayout}
              style={[
                styles.fittingCard,
                {
                  backgroundColor: isFreeFittingActive
                    ? colors.successSoft
                    : colors.surface,
                  borderColor: isFreeFittingActive
                    ? colors.success
                    : colors.border,
                  opacity: totals.qualifiesForFreeFitting ? 1 : 0.72,
                },
              ]}
            >
              <AppIcon
                name={isFreeFittingActive ? "check-circle" : "wrench-outline"}
                size={22}
                color={isFreeFittingActive ? colors.success : colors.textMuted}
              />

              <View style={styles.fittingCopy}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.fittingTitle,
                    { color: colors.text },
                  ]}
                  numberOfLines={1}
                >
                  Free fitting at Vapi shop
                </Text>
                {!totals.qualifiesForFreeFitting ? (
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    Add {remainingForFreeFitting} more tyre to unlock
                  </Text>
                ) : null}
              </View>

              <Switch
                value={isFreeFittingActive}
                onValueChange={setFreeFittingEnabled}
                disabled={!totals.qualifiesForFreeFitting}
                trackColor={{ false: colors.border, true: colors.success }}
                thumbColor={colors.onPrimary}
                accessibilityLabel="Free fitting at Vapi shop"
              />
            </Animated.View>

            {/* Compact Total Card with Struck-Through MRP & Locked-Only Progress Bar */}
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
              <View style={styles.totalRow}>
                <Text
                  style={[
                    typography.bodyMedium,
                    { color: colors.textSecondary },
                  ]}
                >
                  Total
                </Text>
                {totals.totalSavings > 0 ? (
                  <StatusPill
                    label={`Save ${formatINR(totals.totalSavings)}`}
                    tone="warning"
                  />
                ) : null}
              </View>

              <View style={styles.totalAmountRow}>
                <Text
                  style={[
                    typography.display,
                    tabularNums,
                    { color: colors.text },
                  ]}
                >
                  {totals.estimatedTotal > 0
                    ? `${formatINR(totals.estimatedTotal)}${totals.hasQuoteOnlyItems ? " + quote" : ""}`
                    : "Quote on WhatsApp"}
                </Text>
                {totals.totalSavings > 0 &&
                totals.mrpTotal > totals.estimatedTotal ? (
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      styles.mrpTotalText,
                      { color: colors.textMuted },
                    ]}
                  >
                    {formatINR(totals.mrpTotal)}
                  </Text>
                ) : null}
              </View>

              <PerkProgressBar totalTyres={totals.totalTyres} />
            </Animated.View>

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
              {BAG_PAYMENT_NOTE}
            </Animated.Text>

            <PrimaryButton
              variant="whatsapp"
              disabled={handoffSuccess}
              icon={handoffSuccess ? "check-circle" : "whatsapp"}
              label={handoffSuccess ? "Opening WhatsApp…" : ctaLabel}
              onPress={() => setDetailsSheetOpen(true)}
            />
          </Animated.View>

          {/* Address & Payment Bottom Sheet */}
          <OrderDetailsSheet
            visible={detailsSheetOpen}
            initialDetails={customerDetails}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: screenPadding.compact,
    paddingVertical: spacing.sm + 2,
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
  headerCenter: {
    alignItems: "center",
  },
  headerLeftAligned: {
    alignItems: "flex-start",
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
    fontSize: 14,
  },
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm + 2,
  },
  addMoreRow: {
    minHeight: touchTarget.minIcon,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  addMoreLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  addMoreLabel: {
    fontWeight: "700",
  },
  fittingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  fittingCopy: {
    flex: 1,
    gap: 1,
  },
  fittingTitle: {
    fontWeight: "700",
  },
  totalCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.xs + 2,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  totalAmountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  mrpTotalText: {
    textDecorationLine: "line-through",
    fontWeight: "600",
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
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm + 2,
  },
  emptySubtext: {
    textAlign: "center",
  },
  browseBtn: {
    marginTop: spacing.sm,
    minWidth: 200,
  },
});
