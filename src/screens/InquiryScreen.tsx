import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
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
import { VAPI_HUBS } from "@/constants/hubs";
import { HubSelector } from "@/features/inquiry/components/HubSelector";
import { InquiryItemRow } from "@/features/inquiry/components/InquiryItemRow";
import { VapiAreaChips } from "@/features/inquiry/components/VapiAreaChips";
import { useTheme } from "@/hooks";
import { useInquiry } from "@/store";
import { radius, screenPadding, spacing, touchTarget, typography } from "@/theme";
import { triggerSuccessHaptic } from "@/utils/haptics";
import { formatINR, openWhatsAppInquiry } from "@/utils/whatsapp";

export function InquiryScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    items,
    totals,
    selectedHubId,
    selectedArea,
    addTyre,
    decrementTyre,
    toggleFitting,
    setSelectedHubId,
    setSelectedArea,
  } = useInquiry();

  const [handoffSuccess, setHandoffSuccess] = useState(false);

  const activeHub = VAPI_HUBS[selectedHubId];

  const handleSendWhatsApp = async () => {
    if (items.length === 0) return;

    triggerSuccessHaptic();
    setHandoffSuccess(true);

    // Brief confirmation pulse before opening wa.me
    setTimeout(async () => {
      const opened = await openWhatsAppInquiry({
        items,
        hubId: selectedHubId,
        area: selectedArea,
      });

      setHandoffSuccess(false);

      if (!opened) {
        Alert.alert(
          "WhatsApp Not Found",
          `Could not open WhatsApp automatically. Call or message ${activeHub.label} at ${activeHub.displayPhone}.`
        );
      }
    }, 260);
  };

  return (
    <Screen edges={["top"]}>
      {/* Top Bar */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to tyre catalog"
          style={[
            styles.backButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <AppIcon name="arrow-left" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[typography.title, { color: colors.text }]}>
            Your Inquiry
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {totals.totalTyres}{" "}
            {totals.totalTyres === 1 ? "tyre" : "tyres"} selected
          </Text>
        </View>

        <View style={styles.headerSpacer} />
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
            onPress={() => router.back()}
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

              <Text style={[typography.display, { color: colors.text }]}>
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

            {/* Hub 1 vs Hub 2 Selector */}
            <HubSelector
              selectedHubId={selectedHubId}
              onSelectHub={setSelectedHubId}
            />

            {/* One-Tap Vapi Area Chips */}
            <VapiAreaChips
              selectedArea={selectedArea}
              onSelectArea={setSelectedArea}
            />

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
                Confirmed on WhatsApp — no online payment needed. Pay directly at{" "}
                {activeHub.shortName} after checking your tyre.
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
                paddingBottom: Math.max(insets.bottom, spacing.md),
              },
            ]}
          >
            <PrimaryButton
              variant="whatsapp"
              icon={handoffSuccess ? "check-circle" : "whatsapp"}
              label={
                handoffSuccess
                  ? "Opening WhatsApp…"
                  : "Send Inquiry on WhatsApp"
              }
              onPress={() => void handleSendWhatsApp()}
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
