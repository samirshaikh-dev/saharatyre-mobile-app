import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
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
import { INQUIRY_DISPLAY_PHONE } from "@/constants/shop";
import { InquiryItemRow } from "@/features/inquiry/components/InquiryItemRow";
import { PerkProgressBar } from "@/features/inquiry/components/PerkProgressBar";
import { VapiAreaChips } from "@/features/inquiry/components/VapiAreaChips";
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
    selectedArea,
    addTyre,
    decrementTyre,
    toggleFitting,
    setSelectedArea,
    clearBag,
  } = useInquiry();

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

  const handleSendWhatsApp = () => {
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

    const delayMs = motionEnabled ? motion.duration.handoff : motion.duration.tap;
    handoffTimerRef.current = setTimeout(() => {
      handoffTimerRef.current = null;
      void openWhatsAppInquiry({
        items,
        area: selectedArea,
      }).then((opened) => {
        setHandoffSuccess(false);
        if (opened) {
          clearBag();
        } else {
          setHandoffError(
            `Could not open WhatsApp automatically. Message or call SaharaTyre Vapi at ${INQUIRY_DISPLAY_PHONE}.`
          );
        }
      });
    }, delayMs);
  };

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
            isTabScreen && { paddingBottom: 96 + insets.bottom },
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
            Tap + Add on any Bike or Scooty tyre to build your Vapi inquiry.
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
              {
                paddingBottom:
                  (isTabScreen ? 188 : 120) + insets.bottom,
              },
            ]}
          >
            {/* Selected Tyres List */}
            <View style={styles.section}>
              {items.map((item) => (
                <InquiryItemRow
                  key={item.tyre.id}
                  item={item}
                  qualifiesForFreeFitting={totals.qualifiesForFreeFitting}
                  onIncrement={addTyre}
                  onDecrement={decrementTyre}
                  onToggleFitting={toggleFitting}
                />
              ))}
            </View>

            {/* Estimated Total Card */}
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
                <Text style={[typography.bodyMedium, { color: colors.textMuted }]}>
                  Estimated Total
                </Text>
                {totals.totalSavings > 0 ? (
                  <StatusPill
                    label={`Save ${formatINR(totals.totalSavings)}`}
                    tone="warning"
                  />
                ) : null}
              </View>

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

              <PerkProgressBar totalTyres={totals.totalTyres} />
            </View>

            {/* One-Tap Vapi Area Chips */}
            <VapiAreaChips
              selectedArea={selectedArea}
              onSelectArea={setSelectedArea}
            />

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
              <Text style={[typography.body, styles.noteText, { color: colors.text }]}>
                Confirmed on WhatsApp — no online payment needed. Pay directly at
                our Vapi shop after checking your tyre.
              </Text>
            </View>
          </ScrollView>

          {/* Docked Primary WhatsApp CTA */}
          <Animated.View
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
              label={
                handoffSuccess
                  ? "Opening WhatsApp…"
                  : "Send on WhatsApp"
              }
              onPress={handleSendWhatsApp}
            />
          </Animated.View>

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
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm + 4,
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
    paddingTop: spacing.md,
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
