import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { BrandHeader } from "@/components/ui/BrandHeader";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import {
  getShopOpenStatus,
  type ShopOpenStatus,
} from "@/constants/shop";
import { ShopScreenSkeleton } from "@/features/shop/components/ShopScreenSkeleton";
import { useTheme } from "@/hooks";
import { hasApiBaseUrl } from "@/services/api/client";
import { logQuoteInquiry } from "@/services/inquiryApi";
import { fetchShopStatus } from "@/services/shopApi";
import { useShopConfig } from "@/store";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import {
  radius,
  screenPadding,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";

interface FormattedAddressLines {
  line1: string;
  landmarkLine: string | null;
  line3: string | null;
}

/**
 * Splits a comma-separated shop address into 3 scannable lines,
 * isolating the landmark segment (e.g. "Char Rasta, near CNG Pump") for bold emphasis.
 */
function formatAddressLines(address: string): FormattedAddressLines {
  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 5) {
    return { line1: address, landmarkLine: null, line3: null };
  }

  const landmarkIndex = parts.findIndex((part) =>
    /\b(near|opp|opposite|behind|beside|next to)\b/i.test(part)
  );

  if (landmarkIndex >= 1 && landmarkIndex < parts.length - 1) {
    const landmarkStart = Math.max(1, landmarkIndex - 1);
    const line1 = parts.slice(0, landmarkStart).join(", ");
    const landmarkLine = parts.slice(landmarkStart, landmarkIndex + 1).join(", ");
    const line3 = parts.slice(landmarkIndex + 1).join(", ");
    return { line1, landmarkLine, line3 };
  }

  const third = Math.ceil(parts.length / 3);
  return {
    line1: parts.slice(0, third).join(", "),
    landmarkLine: parts.slice(third, third * 2).join(", "),
    line3: parts.slice(third * 2).join(", ") || null,
  };
}

function TyreSidewallIllustration() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.sidewallBox,
        {
          backgroundColor: colors.backgroundSubtle,
          borderColor: colors.border,
        },
      ]}
      accessible
      accessibilityLabel="Illustration of a tyre sidewall showing the highlighted size text 90/90-12"
    >
      <View
        style={[
          styles.tyreOuterRing,
          {
            backgroundColor: colors.text,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.tyreSidewall,
            {
              borderColor: colors.textMuted,
            },
          ]}
        >
          <View
            style={[
              styles.sizeHighlightPill,
              {
                backgroundColor: colors.primary,
                borderColor: colors.surface,
              },
            ]}
          >
            <Text
              style={[
                styles.sizeHighlightText,
                tabularNums,
                { color: colors.onPrimary },
              ]}
            >
              90/90-12
            </Text>
          </View>

          <View
            style={[
              styles.tyreRim,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <AppIcon name="tire" size={20} color={colors.textMuted} />
          </View>
        </View>
      </View>
    </View>
  );
}

export function ShopScreen() {
  const { colors } = useTheme();
  const {
    shopConfig,
    loading: shopConfigLoading,
    error: shopConfigError,
    refreshShopConfig,
  } = useShopConfig();
  const shimmerStyle = useSkeletonShimmer();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(() => hasApiBaseUrl());
  const [openStatus, setOpenStatus] = useState<ShopOpenStatus>(() =>
    getShopOpenStatus(new Date(), shopConfig.openingHours)
  );

  const addressLines = useMemo(
    () => formatAddressLines(shopConfig.address),
    [shopConfig.address]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const syncStatus = () => {
        setOpenStatus(getShopOpenStatus(new Date(), shopConfig.openingHours));
        if (!hasApiBaseUrl()) {
          setStatusLoading(false);
          return;
        }
        void fetchShopStatus()
          .then((live) => {
            if (active && live) {
              setOpenStatus(live);
            }
          })
          .finally(() => {
            if (active) {
              setStatusLoading(false);
            }
          });
      };

      syncStatus();
      const interval = setInterval(syncStatus, 60_000);
      return () => {
        active = false;
        clearInterval(interval);
      };
    }, [shopConfig.openingHours])
  );

  const openExternal = async (url: string, fallbackMessage: string) => {
    setActionError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setActionError(fallbackMessage);
    }
  };

  const handleCall = () => {
    void openExternal(
      `tel:${shopConfig.phoneDigits}`,
      `Could not start a phone call. Dial ${shopConfig.displayPhone}.`
    );
  };

  const handleWhatsApp = () => {
    const greeting = encodeURIComponent(
      `Hi ${shopConfig.name} Vapi, I have a question about 2-wheeler tyres.`
    );
    void openExternal(
      `https://wa.me/${shopConfig.whatsappDigits}?text=${greeting}`,
      `Could not open WhatsApp. Message ${shopConfig.displayPhone}.`
    );
  };

  const handleSendSizePhoto = () => {
    logQuoteInquiry({
      type: "size_help",
      sourceScreen: "shop_screen",
    });
    const message = encodeURIComponent(
      `Hi ${shopConfig.name} Vapi, I couldn't find my tyre size. I'm sending a photo of my tyre sidewall — please help check the right tyre and price.`
    );
    void openExternal(
      `https://wa.me/${shopConfig.whatsappDigits}?text=${message}`,
      `Could not open WhatsApp. Send your tyre photo to ${shopConfig.displayPhone}.`
    );
  };

  const handleDirections = () => {
    void openExternal(
      shopConfig.mapUrl,
      `Could not open Maps. Search "${shopConfig.name}, ${shopConfig.city}".`
    );
  };

  const handleRateOnGoogle = () => {
    void openExternal(
      shopConfig.googleReviewUrl,
      `Could not open Google Reviews. Search "${shopConfig.name}, ${shopConfig.city}" on Google.`
    );
  };

  const handleShareShop = async () => {
    setActionError(null);
    const shareMessage = [
      `${shopConfig.name} — ${shopConfig.city}`,
      `2-Wheeler Tyres (Bike & Scooty)`,
      `Address: ${shopConfig.address}`,
      `Hours: ${shopConfig.openingHours.monSat.daysLabel} ${shopConfig.openingHours.monSat.rangeLabel} · ${shopConfig.openingHours.sunday.daysLabel}: ${shopConfig.openingHours.sunday.rangeLabel}`,
      `Phone / WhatsApp: ${shopConfig.displayPhone}`,
      `Directions: ${shopConfig.mapUrl}`,
    ].join("\n");

    try {
      await Share.share({
        title: `${shopConfig.name}, ${shopConfig.city}`,
        message: shareMessage,
      });
    } catch {
      setActionError("Could not open the share sheet right now.");
    }
  };

  const bottomPadding =
    (scrollTabBar && scrollTabBar.tabBarHeightPx > 0
      ? scrollTabBar.tabBarHeightPx
      : insets.bottom) + spacing.lg;

  return (
    <Screen edges={["top"]}>
      {/* Shared Brand Header */}
      <BrandHeader />

      {shopConfigLoading ? (
        <ShopScreenSkeleton bottomPadding={bottomPadding} />
      ) : (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: bottomPadding,
          },
        ]}
      >
        {/* One-Tap Contact & Directions Actions */}
        <View style={styles.actionsSection}>
          <PrimaryButton
            label="WhatsApp Shop"
            variant="whatsapp"
            icon="whatsapp"
            onPress={handleWhatsApp}
          />

          <View style={styles.secondaryActionRow}>
            <PressableScale
              onPress={handleCall}
              accessibilityRole="button"
              accessibilityLabel={`Call ${shopConfig.name} at ${shopConfig.displayPhone}`}
              style={[
                styles.callBtn,
                {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <AppIcon name="phone" size={20} color={colors.onPrimary} />
              <View style={styles.callTextCol}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.callLabel,
                    { color: colors.onPrimary },
                  ]}
                  numberOfLines={1}
                >
                  Call
                </Text>
                <Text
                  style={[
                    styles.callSubtext,
                    tabularNums,
                    { color: colors.onPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {shopConfig.displayPhone}
                </Text>
              </View>
            </PressableScale>

            <PressableScale
              onPress={handleDirections}
              accessibilityRole="button"
              accessibilityLabel="Open directions in Maps"
              style={[
                styles.directionsBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  shadowColor: colors.neumorphicShadow,
                },
              ]}
            >
              <AppIcon
                name="directions"
                size={22}
                color={colors.primaryText}
              />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.directionsLabel,
                  { color: colors.text },
                ]}
              >
                Directions
              </Text>
            </PressableScale>
          </View>
        </View>

        {shopConfigError ? (
          <View
            style={[
              styles.noticeBox,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.warning,
              },
            ]}
          >
            <AppIcon
              name="wifi-off"
              size={18}
              color={colors.warning}
            />
            <Text
              style={[
                typography.caption,
                styles.errorText,
                { color: colors.text },
              ]}
            >
              {shopConfigError}
            </Text>
            <PressableScale
              onPress={() => void refreshShopConfig()}
              accessibilityRole="button"
              accessibilityLabel="Retry loading shop details"
              hitSlop={8}
            >
              <Text
                style={[
                  typography.caption,
                  { color: colors.primaryText, fontWeight: "700" },
                ]}
              >
                Retry
              </Text>
            </PressableScale>
          </View>
        ) : null}

        {actionError ? (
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
              {actionError}
            </Text>
          </View>
        ) : null}

        {/* "Can't find your size?" Photo Helper Card */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.sizeHelperTop}>
            <TyreSidewallIllustration />
            <View style={styles.sizeHelperCopy}>
              <Text
                style={[
                  typography.bodyMedium,
                  styles.cardHeading,
                  { color: colors.text },
                ]}
              >
                Can&apos;t find your size?
              </Text>
              <Text
                style={[typography.body, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                Snap the numbers printed on your tyre sidewall — we&apos;ll
                match it on WhatsApp.
              </Text>
            </View>
          </View>

          <PressableScale
            onPress={handleSendSizePhoto}
            accessibilityRole="button"
            accessibilityLabel="Send a photo on WhatsApp to check tyre size"
            style={[
              styles.outlinedWhatsappBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.whatsapp,
              },
            ]}
          >
            <AppIcon name="camera-outline" size={22} color={colors.whatsapp} />
            <Text
              style={[
                typography.bodyMedium,
                styles.outlinedWhatsappLabel,
                { color: colors.whatsapp },
              ]}
            >
              Send a photo on WhatsApp
            </Text>
          </PressableScale>
        </View>

        {/* Shop Info Card: Live Open Status, Split Hours, 3-Line Address */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Open / Closed Status Badge */}
          <View style={styles.statusHeaderRow}>
            {statusLoading ? (
              <SkeletonBlock
                shimmerStyle={shimmerStyle}
                style={styles.statusBadgeSkeleton}
              />
            ) : (
            <View
              style={[
                styles.openBadge,
                {
                  backgroundColor: openStatus.isOpen
                    ? colors.successSoft
                    : colors.backgroundSubtle,
                },
              ]}
              accessibilityRole="text"
              accessibilityLabel={openStatus.label}
            >
              <View
                style={[
                  styles.openDot,
                  {
                    backgroundColor: openStatus.isOpen
                      ? colors.success
                      : colors.textSecondary,
                  },
                ]}
              />
              <Text
                style={[
                  typography.caption,
                  tabularNums,
                  styles.openBadgeText,
                  {
                    color: openStatus.isOpen
                      ? colors.success
                      : colors.textSecondary,
                  },
                ]}
              >
                {openStatus.label}
              </Text>
            </View>
            )}
          </View>

          <View style={styles.infoRow}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="clock-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                Opening Hours
                {shopConfig.openingHours.isPlaceholder ? " (Placeholder)" : ""}
              </Text>
              <View style={styles.hoursTable}>
                <View style={styles.hoursLine}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.hoursDay,
                      {
                        color: shopConfig.openingHours.monSat.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {shopConfig.openingHours.monSat.daysLabel}
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      {
                        color: shopConfig.openingHours.monSat.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {shopConfig.openingHours.monSat.isClosed
                      ? "Closed"
                      : shopConfig.openingHours.monSat.rangeLabel}
                  </Text>
                </View>
                <View style={styles.hoursLine}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.hoursDay,
                      {
                        color: shopConfig.openingHours.sunday.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {shopConfig.openingHours.sunday.daysLabel}
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      {
                        color: shopConfig.openingHours.sunday.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {shopConfig.openingHours.sunday.isClosed
                      ? "Closed"
                      : shopConfig.openingHours.sunday.rangeLabel}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="map-marker-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                Shop Address
              </Text>
              <View style={styles.addressLines}>
                <Text style={[typography.body, { color: colors.text }]}>
                  {addressLines.line1}
                </Text>
                {addressLines.landmarkLine ? (
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.landmarkLine,
                      { color: colors.text },
                    ]}
                  >
                    {addressLines.landmarkLine}
                  </Text>
                ) : null}
                {addressLines.line3 ? (
                  <Text style={[typography.body, { color: colors.text }]}>
                    {addressLines.line3}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        {/* Secondary Utility Buttons: Rate on Google & Share Shop */}
        <View style={styles.utilityRow}>
          <PressableScale
            onPress={handleRateOnGoogle}
            accessibilityRole="button"
            accessibilityLabel="Rate SaharaTyre on Google"
            style={[
              styles.utilityBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <AppIcon name="star-outline" size={20} color={colors.warning} />
            <Text
              style={[
                typography.caption,
                styles.utilityLabel,
                { color: colors.text },
              ]}
              numberOfLines={1}
            >
              Rate us on Google
            </Text>
          </PressableScale>

          <PressableScale
            onPress={() => void handleShareShop()}
            accessibilityRole="button"
            accessibilityLabel="Share SaharaTyre shop details"
            style={[
              styles.utilityBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <AppIcon
              name="share-variant-outline"
              size={20}
              color={colors.primaryText}
            />
            <Text
              style={[
                typography.caption,
                styles.utilityLabel,
                { color: colors.text },
              ]}
              numberOfLines={1}
            >
              Share shop
            </Text>
          </PressableScale>
        </View>
      </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
  },
  actionsSection: {
    gap: spacing.sm + 2,
  },
  secondaryActionRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  callBtn: {
    flex: 1,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  callTextCol: {
    alignItems: "flex-start",
    flexShrink: 1,
  },
  callLabel: {
    fontWeight: "700",
    lineHeight: 19,
  },
  callSubtext: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "600",
    opacity: 0.92,
  },
  directionsBtn: {
    flex: 1,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  directionsLabel: {
    fontWeight: "700",
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontWeight: "600",
  },
  infoCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  statusHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusBadgeSkeleton: {
    width: 170,
    height: 30,
    borderRadius: radius.full,
  },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  openDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  openBadgeText: {
    fontWeight: "700",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextCol: {
    flex: 1,
    gap: 4,
  },
  sectionLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  hoursTable: {
    gap: 4,
  },
  hoursLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  hoursDay: {
    fontWeight: "600",
  },
  addressLines: {
    gap: 2,
  },
  landmarkLine: {
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  cardHeading: {
    fontWeight: "700",
    fontSize: 17,
    lineHeight: 22,
  },
  sizeHelperTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  sizeHelperCopy: {
    flex: 1,
    gap: 4,
  },
  outlinedWhatsappBtn: {
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  outlinedWhatsappLabel: {
    fontWeight: "700",
  },
  sidewallBox: {
    width: 92,
    height: 92,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tyreOuterRing: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tyreSidewall: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  sizeHighlightPill: {
    position: "absolute",
    top: -6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
    zIndex: 2,
  },
  sizeHighlightText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  tyreRim: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  utilityRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  utilityBtn: {
    flex: 1,
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
  utilityLabel: {
    fontWeight: "700",
    fontSize: 14,
  },
});
