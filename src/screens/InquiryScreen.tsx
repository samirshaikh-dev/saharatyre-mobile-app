import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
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
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import {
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

const MIN_ADDRESS_LENGTH = 10;

interface InquiryScreenProps {
  isTabScreen?: boolean;
}

function hasCompleteDetails(details: CustomerOrderDetails): boolean {
  return (
    details.address.trim().length >= MIN_ADDRESS_LENGTH &&
    details.paymentMethod !== null
  );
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
  } = useInquiry();

  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [dockHeight, setDockHeight] = useState(88);
  const [handoffSuccess, setHandoffSuccess] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkScale = useSharedValue(0.8);
  const ringScale = useSharedValue(0.9);
  const ringOpacity = useSharedValue(0);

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

  const checkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const ringAnimatedStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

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

  const triggerWhatsAppHandoff = (details: CustomerOrderDetails) => {
    if (items.length === 0 || handoffSuccess) return;

    setHandoffError(null);
    haptics.success();
    setHandoffSuccess(true);

    if (motionEnabled) {
      checkScale.set(0.7);
      checkScale.set(
        withSequence(
          withSpring(1.12, motion.spring.press),
          withTiming(1, { duration: motion.duration.tap })
        )
      );
      ringScale.set(0.9);
      ringOpacity.set(0.55);
      ringScale.set(withTiming(1.55, { duration: motion.duration.handoff }));
      ringOpacity.set(withTiming(0, { duration: motion.duration.handoff }));
    } else {
      checkScale.set(1);
      ringOpacity.set(0);
    }

    const delayMs = motionEnabled
      ? motion.duration.handoff
      : motion.duration.tap;
    handoffTimerRef.current = setTimeout(() => {
      handoffTimerRef.current = null;
      void openWhatsAppInquiry({
        items,
        area: details.area,
        address: details.address,
        name: details.name,
        paymentMethod: details.paymentMethod,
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

  const handlePrimaryWhatsAppPress = () => {
    if (items.length === 0 || handoffSuccess) return;
    if (!hasCompleteDetails(customerDetails)) {
      setDetailsSheetOpen(true);
      return;
    }
    triggerWhatsAppHandoff(customerDetails);
  };

  const handleConfirmOrderDetails = (nextDetails: CustomerOrderDetails) => {
    updateCustomerDetails(nextDetails);
    setDetailsSheetOpen(false);
    triggerWhatsAppHandoff(nextDetails);
  };

  const isFreeFittingActive =
    totals.qualifiesForFreeFitting && freeFittingEnabled;
  const remainingForFreeFitting = Math.max(
    0,
    FREE_FITTING_TYRE_THRESHOLD - totals.totalTyres
  );

  const ctaLabel =
    totals.estimatedTotal > 0
      ? `Send on WhatsApp · ${formatINR(totals.estimatedTotal)}`
      : "Send on WhatsApp";

  const detailsComplete = hasCompleteDetails(customerDetails);
  const paymentSummaryLabel =
    customerDetails.paymentMethod === "upi"
      ? "Pay by UPI"
      : customerDetails.paymentMethod === "cash"
        ? "Pay by Cash"
        : null;
  const addressPreview = [
    customerDetails.address.trim(),
    customerDetails.area && customerDetails.area !== "Other"
      ? customerDetails.area
      : "",
  ]
    .filter(Boolean)
    .join(", ");

  const tabBarClearance =
    isTabScreen && scrollTabBar && scrollTabBar.tabBarHeightPx > 0
      ? scrollTabBar.tabBarHeightPx
      : insets.bottom;
  const scrollBottomPadding = dockHeight + tabBarClearance + spacing.lg;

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
              { color: colors.textMuted },
            ]}
          >
            {totals.totalTyres}{" "}
            {totals.totalTyres === 1 ? "tyre" : "tyres"} selected
          </Text>
        </View>

        {!isTabScreen ? <View style={styles.headerSpacer} /> : null}
      </View>

      {items.length === 0 ? (
        <Animated.View
          entering={
            motionEnabled
              ? ZoomIn.duration(motion.duration.entrance)
              : FadeIn.duration(motion.duration.tap)
          }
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
              { color: colors.textMuted },
            ]}
          >
            Tap + Add on any Bike or Scooty tyre to build your Vapi order.
          </Text>
          <PrimaryButton
            label="Browse 2W Tyres"
            onPress={handleGoBack}
            style={styles.browseBtn}
          />
        </Animated.View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: scrollBottomPadding },
            ]}
          >
            {/* Selected Tyres List */}
            <View style={styles.section}>
              {items.map((item) => (
                <InquiryItemRow
                  key={item.tyre.id}
                  item={item}
                  onIncrement={addTyre}
                  onDecrement={decrementTyre}
                />
              ))}
            </View>

            {/* Single Order-Level Free Fitting Switch Row */}
            <View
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
              <View
                style={[
                  styles.fittingIconBox,
                  {
                    backgroundColor: isFreeFittingActive
                      ? colors.surface
                      : colors.backgroundSubtle,
                  },
                ]}
              >
                <AppIcon
                  name={isFreeFittingActive ? "check-circle" : "wrench-outline"}
                  size={22}
                  color={
                    isFreeFittingActive ? colors.success : colors.textMuted
                  }
                />
              </View>

              <View style={styles.fittingCopy}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.fittingTitle,
                    { color: colors.text },
                  ]}
                >
                  Free fitting at Vapi shop
                </Text>
                <Text
                  style={[
                    typography.caption,
                    {
                      color: isFreeFittingActive
                        ? colors.success
                        : colors.textMuted,
                    },
                  ]}
                >
                  {totals.qualifiesForFreeFitting
                    ? isFreeFittingActive
                      ? "Included free with your 2+ tyres"
                      : "Turn on for complimentary fitting"
                    : `Add ${remainingForFreeFitting} more tyre to unlock (2+ tyres)`}
                </Text>
              </View>

              <Switch
                value={isFreeFittingActive}
                onValueChange={setFreeFittingEnabled}
                disabled={!totals.qualifiesForFreeFitting}
                trackColor={{ false: colors.border, true: colors.success }}
                thumbColor={colors.onPrimary}
                accessibilityLabel="Free fitting at Vapi shop"
              />
            </View>

            {/* Total Card with Struck-Through MRP & Perk Progress */}
            <View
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
                  style={[typography.bodyMedium, { color: colors.textMuted }]}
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
            </View>

            {/* Compact Address & Payment Summary Row */}
            <PressableScale
              onPress={() => setDetailsSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={
                detailsComplete
                  ? "Edit saved address and payment preference"
                  : "Add address and payment preference"
              }
              style={[
                styles.summaryCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.summaryIconBox,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <AppIcon
                  name="map-marker-outline"
                  size={20}
                  color={colors.primaryText}
                />
              </View>

              <View style={styles.summaryCopy}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.summaryTitle,
                    { color: colors.text },
                  ]}
                >
                  Address and payment
                </Text>
                <Text
                  style={[typography.caption, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {detailsComplete
                    ? [paymentSummaryLabel, addressPreview]
                        .filter(Boolean)
                        .join(" · ")
                    : "Add address and payment preference"}
                </Text>
              </View>

              <View style={styles.summaryAction}>
                <Text
                  style={[
                    typography.caption,
                    styles.summaryActionText,
                    { color: colors.primaryText },
                  ]}
                >
                  {detailsComplete ? "Edit" : "Add"}
                </Text>
                <AppIcon
                  name="chevron-right"
                  size={18}
                  color={colors.primaryText}
                />
              </View>
            </PressableScale>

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

            {/* Short Confirmation Note */}
            <View
              style={[
                styles.noteBox,
                {
                  backgroundColor: colors.backgroundSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <AppIcon
                name="shield-check-outline"
                size={20}
                color={colors.success}
              />
              <Text
                style={[typography.body, styles.noteText, { color: colors.text }]}
              >
                Confirmed on WhatsApp — no online payment needed. Pay directly
                at our Vapi shop or on delivery.
              </Text>
            </View>
          </ScrollView>

          {/* Docked Primary WhatsApp CTA */}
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
            <PrimaryButton
              variant="whatsapp"
              disabled={handoffSuccess}
              icon={handoffSuccess ? "check-circle" : "whatsapp"}
              label={handoffSuccess ? "Opening WhatsApp…" : ctaLabel}
              onPress={handlePrimaryWhatsAppPress}
            />
          </Animated.View>

          {/* Address & Payment Bottom Sheet */}
          <OrderDetailsSheet
            visible={detailsSheetOpen}
            initialDetails={customerDetails}
            ctaLabel={ctaLabel}
            onClose={() => setDetailsSheetOpen(false)}
            onConfirm={handleConfirmOrderDetails}
          />

          {/* Brief 400ms Green Checkmark Pulse before opening wa.me */}
          {handoffSuccess ? (
            <Animated.View
              pointerEvents="none"
              entering={FadeIn.duration(motion.duration.tap)}
              exiting={FadeOut.duration(motion.duration.tap)}
              style={styles.handoffOverlay}
            >
              <View
                style={[
                  styles.handoffCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.whatsapp,
                  },
                ]}
              >
                <View style={styles.checkWrap}>
                  <Animated.View
                    style={[
                      styles.pulseRing,
                      ringAnimatedStyle,
                      { borderColor: colors.whatsapp },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.checkCircle,
                      checkAnimatedStyle,
                      { backgroundColor: colors.whatsapp },
                    ]}
                  >
                    <AppIcon name="check" size={32} color={colors.onWhatsapp} />
                  </Animated.View>
                </View>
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
    borderBottomWidth: 1,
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
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm + 2,
  },
  fittingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  fittingIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  fittingCopy: {
    flex: 1,
    gap: 2,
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
  summaryCard: {
    minHeight: touchTarget.primaryCtaHeight + 8,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  summaryIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  summaryTitle: {
    fontWeight: "700",
  },
  summaryAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  summaryActionText: {
    fontWeight: "700",
    fontSize: 14,
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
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
    paddingTop: spacing.sm + 4,
    ...Platform.select({
      web: {
        backdropFilter: "blur(14px)",
      },
    }),
  },
  handoffOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  handoffCard: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: "center",
    gap: spacing.sm + 2,
    elevation: 8,
  },
  checkWrap: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: radius.full,
    borderWidth: 3,
  },
  checkCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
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
