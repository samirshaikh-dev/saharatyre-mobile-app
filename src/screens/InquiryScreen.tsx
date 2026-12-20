import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import { INQUIRY_DISPLAY_PHONE } from "@/constants/shop";
import { InquiryItemRow } from "@/features/inquiry/components/InquiryItemRow";
import { VapiAreaChips } from "@/features/inquiry/components/VapiAreaChips";
import { useTheme } from "@/hooks";
import { useInquiry } from "@/store";
import { radius, screenPadding, spacing, tabularNums, touchTarget, typography } from "@/theme";
import { triggerSuccessHaptic } from "@/utils/haptics";
import { safeGoBack } from "@/utils/navigation";
import { formatINR, openWhatsAppInquiry } from "@/utils/whatsapp";

interface InquiryScreenProps {
  isTabScreen?: boolean;
}

export function InquiryScreen({ isTabScreen = true }: InquiryScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    items,
    totals,
    selectedArea,
    addTyre,
    decrementTyre,
    toggleFitting,
    setSelectedArea,
  } = useInquiry();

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

  const handleGoBack = () => {
    if (isTabScreen) {
      router.navigate("/(tabs)/index");
      return;
    }
    safeGoBack("/(tabs)/index");
  };

  const handleSendWhatsApp = () => {
    if (items.length === 0 || handoffSuccess) return;

    setHandoffError(null);
    triggerSuccessHaptic();
    setHandoffSuccess(true);

    // Brief confirmation pulse before opening wa.me
    handoffTimerRef.current = setTimeout(() => {
      handoffTimerRef.current = null;
      void openWhatsAppInquiry({
        items,
        area: selectedArea,
      }).then((opened) => {
        setHandoffSuccess(false);
        if (!opened) {
          setHandoffError(
            `Could not open WhatsApp automatically. Message or call SaharaTyre Vapi at ${INQUIRY_DISPLAY_PHONE}.`
          );
        }
      });
    }, 260);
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
          <Pressable
            onPress={handleGoBack}
            accessibilityRole="button"
            accessibilityLabel="Back to tyre catalog"
            style={[
              styles.backButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <AppIcon name="arrow-left" size={22} color={colors.text} />
          </Pressable>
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
        <View style={styles.emptyState}>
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
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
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

              {totals.qualifiesForFreeFitting ? (
                <View style={styles.perkLine}>
                  <AppIcon
                    name="check-circle"
                    size={16}
                    color={colors.success}
                  />
                  <Text
                    style={[
                      typography.caption,
                      styles.perkText,
                      { color: colors.success },
                    ]}
                  >
                    Free Fitting in Vapi applied (2+ tyres)
                  </Text>
                </View>
              ) : null}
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
          <View
            style={[
              styles.bottomDock,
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
          </View>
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
    paddingBottom: 120,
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
  perkLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  perkText: {
    fontWeight: "700",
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
