import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import {
  SHOP_DESCRIPTION,
  getShopOpenStatus,
  getTodayHoursSummary,
  type ShopOpenStatus,
  type TodayHoursSummary,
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
import { triggerLightHaptic, triggerSuccessHaptic } from "@/utils/haptics";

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
            <AppIcon name="tire" size={14} color={colors.textMuted} />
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
  const [todayHours, setTodayHours] = useState<TodayHoursSummary>(() =>
    getTodayHoursSummary(new Date(), shopConfig.openingHours)
  );
  const [hoursExpanded, setHoursExpanded] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const addressLines = useMemo(
    () => formatAddressLines(shopConfig.address),
    [shopConfig.address]
  );

  const trustChips = useMemo(() => {
    const chips = ["18+ Years", "Vapi GIDC"];
    const freeThreshold = shopConfig.perks.freeFittingTyreThreshold;
    if (freeThreshold && freeThreshold > 0) {
      chips.push(`Free fitting (${freeThreshold}+ tyres)`);
    }
    return chips;
  }, [shopConfig.perks.freeFittingTyreThreshold]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const syncStatus = () => {
        const now = new Date();
        setOpenStatus(getShopOpenStatus(now, shopConfig.openingHours));
        setTodayHours(getTodayHoursSummary(now, shopConfig.openingHours));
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

  const handleCopyAddress = async () => {
    setActionError(null);
    try {
      await Clipboard.setStringAsync(shopConfig.address);
      triggerSuccessHaptic();
      setCopiedAddress(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedAddress(false);
      }, 2200);
    } catch {
      setActionError("Could not copy the address right now.");
    }
  };

  const handleToggleHours = () => {
    triggerLightHaptic();
    setHoursExpanded((prev) => !prev);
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

  const tabBarReserve =
    scrollTabBar && scrollTabBar.tabBarHeightPx > 0
      ? scrollTabBar.tabBarHeightPx
      : 72 + insets.bottom;
  const bottomPadding = tabBarReserve + spacing.xl;

  return (
    <Screen edges={["top"]}>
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
          {/* Shop Identity Hero */}
          <View style={styles.heroSection}>
            <View
              style={[
                styles.heroLogoTile,
                {
                  backgroundColor: colors.logoBackdrop,
                  borderColor: colors.border,
                  shadowColor: colors.neumorphicShadow,
                },
              ]}
            >
              <Image
                source={logoSource}
                style={styles.heroLogo}
                contentFit="contain"
                accessibilityLabel={`${shopConfig.name} logo`}
              />
            </View>

            <Text
              accessibilityRole="header"
              style={[
                typography.display,
                styles.heroTitle,
                { color: colors.text },
              ]}
            >
              {shopConfig.name}
            </Text>

            <Text
              style={[
                typography.body,
                styles.heroDescription,
                { color: colors.textMuted },
              ]}
            >
              {SHOP_DESCRIPTION}
            </Text>

            <View style={styles.trustChipsRow}>
              {trustChips.map((chip) => (
                <View
                  key={chip}
                  style={[
                    styles.trustChip,
                    {
                      backgroundColor: colors.backgroundSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      styles.trustChipText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {chip}
                  </Text>
                </View>
              ))}
            </View>

            {/* Live Open / Closed Status Pill */}
            <View style={styles.heroStatusWrap}>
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
          </View>

          {/* Icon-First Three-Action Row: Call · Directions · WhatsApp */}
          <View style={styles.actionTileRow}>
            <PressableScale
              onPress={handleCall}
              accessibilityRole="button"
              accessibilityLabel={`Call ${shopConfig.name} at ${shopConfig.displayPhone}`}
              style={[
                styles.actionTile,
                {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <AppIcon name="phone" size={24} color={colors.onPrimary} />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.actionTileLabel,
                  { color: colors.onPrimary },
                ]}
                numberOfLines={1}
              >
                Call
              </Text>
            </PressableScale>

            <PressableScale
              onPress={handleDirections}
              accessibilityRole="button"
              accessibilityLabel="Open directions in Maps"
              style={[
                styles.actionTile,
                styles.actionTileOutlined,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  shadowColor: colors.neumorphicShadow,
                },
              ]}
            >
              <AppIcon
                name="directions"
                size={24}
                color={colors.primaryText}
              />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.actionTileLabel,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                Directions
              </Text>
            </PressableScale>

            <PressableScale
              onPress={handleWhatsApp}
              accessibilityRole="button"
              accessibilityLabel={`Message ${shopConfig.name} on WhatsApp`}
              style={[
                styles.actionTile,
                {
                  backgroundColor: colors.whatsapp,
                },
              ]}
            >
              <AppIcon name="whatsapp" size={24} color={colors.onWhatsapp} />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.actionTileLabel,
                  { color: colors.onWhatsapp },
                ]}
                numberOfLines={1}
              >
                WhatsApp
              </Text>
            </PressableScale>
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
              accessibilityLiveRegion="polite"
            >
              <AppIcon name="wifi-off" size={18} color={colors.warning} />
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
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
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

          {/* Merged "Visit us" Card: Collapsible Hours + Address + Copy / Maps */}
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.visitHeaderRow}>
              <Text
                style={[
                  typography.bodyMedium,
                  styles.cardHeading,
                  { color: colors.text },
                ]}
              >
                Visit us
              </Text>
              <PressableScale
                onPress={handleCall}
                accessibilityRole="button"
                accessibilityLabel={`Call ${shopConfig.displayPhone}`}
                hitSlop={8}
              >
                <Text
                  style={[
                    typography.caption,
                    tabularNums,
                    styles.visitPhoneText,
                    { color: colors.textMuted },
                  ]}
                >
                  {shopConfig.displayPhone}
                </Text>
              </PressableScale>
            </View>

            {/* Collapsible Today's Hours */}
            <PressableScale
              onPress={handleToggleHours}
              accessibilityRole="button"
              accessibilityState={{ expanded: hoursExpanded }}
              accessibilityLabel={`Today's opening hours: ${todayHours.rangeLabel}. Tap to ${
                hoursExpanded ? "hide" : "show"
              } full week hours`}
              style={styles.hoursToggleRow}
            >
              <View
                style={[
                  styles.infoIconBox,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <AppIcon
                  name="clock-outline"
                  size={20}
                  color={colors.primaryText}
                />
              </View>
              <View style={styles.infoTextCol}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  Opening Hours
                  {shopConfig.openingHours.isPlaceholder
                    ? " (Placeholder)"
                    : ""}
                </Text>
                <View style={styles.todayHoursLine}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.todayPrefix,
                      { color: colors.text },
                    ]}
                  >
                    Today
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      {
                        color: todayHours.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {todayHours.rangeLabel}
                  </Text>
                </View>
              </View>
              <View style={styles.chevronWrap}>
                <AppIcon
                  name={hoursExpanded ? "chevron-up" : "chevron-down"}
                  size={22}
                  color={colors.textMuted}
                />
              </View>
            </PressableScale>

            {hoursExpanded ? (
              <View
                style={[
                  styles.expandedHoursBox,
                  {
                    backgroundColor: colors.backgroundSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.hoursLine}>
                  <Text
                    style={[
                      typography.body,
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
                      typography.body,
                      tabularNums,
                      styles.hoursRange,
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
                      typography.body,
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
                      typography.body,
                      tabularNums,
                      styles.hoursRange,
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
            ) : null}

            <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            />

            {/* Shop Address with Bold Landmark */}
            <View style={styles.infoRow}>
              <View
                style={[
                  styles.infoIconBox,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <AppIcon
                  name="map-marker-outline"
                  size={20}
                  color={colors.primaryText}
                />
              </View>
              <View style={styles.infoTextCol}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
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

            {/* Copy Address & Open in Maps */}
            <View style={styles.visitActionRow}>
              <PressableScale
                onPress={() => void handleCopyAddress()}
                accessibilityRole="button"
                accessibilityLabel={
                  copiedAddress
                    ? "Shop address copied to clipboard"
                    : "Copy shop address"
                }
                style={[
                  styles.visitActionBtn,
                  {
                    backgroundColor: copiedAddress
                      ? colors.successSoft
                      : colors.backgroundSubtle,
                    borderColor: copiedAddress
                      ? colors.success
                      : colors.border,
                  },
                ]}
              >
                <AppIcon
                  name={copiedAddress ? "check" : "content-copy"}
                  size={18}
                  color={copiedAddress ? colors.success : colors.textSecondary}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.visitActionLabel,
                    {
                      color: copiedAddress ? colors.success : colors.text,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {copiedAddress ? "Copied" : "Copy address"}
                </Text>
              </PressableScale>

              <PressableScale
                onPress={handleDirections}
                accessibilityRole="button"
                accessibilityLabel="Open shop location in Maps"
                style={[
                  styles.visitActionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <AppIcon
                  name="open-in-new"
                  size={18}
                  color={colors.primaryText}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.visitActionLabel,
                    { color: colors.primaryText },
                  ]}
                  numberOfLines={1}
                >
                  Open in Maps
                </Text>
              </PressableScale>
            </View>
          </View>

          {/* Lighter "Can't find your size?" Photo Helper Card */}
          <View
            style={[
              styles.sizeHelperCard,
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
                    styles.sizeHelperHeading,
                    { color: colors.text },
                  ]}
                >
                  Can&apos;t find your size?
                </Text>
                <Text
                  style={[
                    styles.sizeHelperBody,
                    { color: colors.textMuted },
                  ]}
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
              <AppIcon
                name="camera-outline"
                size={20}
                color={colors.whatsapp}
              />
              <Text
                style={[
                  styles.outlinedWhatsappLabel,
                  { color: colors.whatsapp },
                ]}
              >
                Send a photo on WhatsApp
              </Text>
            </PressableScale>
          </View>

          {/* Footer: Spread the word */}
          <View style={styles.footerSection}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              Spread the word
            </Text>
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
                  Rate us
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
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  heroSection: {
    alignItems: "center",
    paddingHorizontal: spacing.xs,
    gap: spacing.sm,
  },
  heroLogoTile: {
    width: 80,
    height: 80,
    borderRadius: 20,
    borderWidth: 1,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.14,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  heroLogo: {
    width: "100%",
    height: "100%",
  },
  heroTitle: {
    textAlign: "center",
  },
  heroDescription: {
    textAlign: "center",
    maxWidth: 340,
  },
  trustChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.xs + 2,
    marginTop: 2,
  },
  trustChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  trustChipText: {
    fontWeight: "600",
  },
  heroStatusWrap: {
    marginTop: spacing.xs,
    alignItems: "center",
  },
  statusBadgeSkeleton: {
    width: 176,
    height: 30,
    borderRadius: radius.full,
  },
  openBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: spacing.sm + 6,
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
  actionTileRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  actionTile: {
    flex: 1,
    minHeight: 74,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.xs + 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionTileOutlined: {
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  actionTileLabel: {
    fontSize: 14,
    lineHeight: 18,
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
  visitHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  cardHeading: {
    fontWeight: "700",
    fontSize: 17,
    lineHeight: 22,
  },
  visitPhoneText: {
    fontWeight: "600",
  },
  hoursToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    minHeight: touchTarget.minIcon,
  },
  todayHoursLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  todayPrefix: {
    fontWeight: "700",
  },
  chevronWrap: {
    paddingLeft: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  expandedHoursBox: {
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    gap: 6,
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
  hoursRange: {
    fontWeight: "600",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
  },
  infoIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextCol: {
    flex: 1,
    gap: 3,
  },
  sectionLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    letterSpacing: 0.1,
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
  visitActionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  visitActionBtn: {
    flex: 1,
    minHeight: touchTarget.minIcon,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
  visitActionLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  sizeHelperCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  sizeHelperTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  sizeHelperCopy: {
    flex: 1,
    gap: 3,
  },
  sizeHelperHeading: {
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 21,
  },
  sizeHelperBody: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  outlinedWhatsappBtn: {
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  outlinedWhatsappLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  sidewallBox: {
    width: 66,
    height: 66,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tyreOuterRing: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tyreSidewall: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  sizeHighlightPill: {
    position: "absolute",
    top: -6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: radius.full,
    borderWidth: 1,
    zIndex: 2,
  },
  sizeHighlightText: {
    fontSize: 8.5,
    lineHeight: 10,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  tyreRim: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footerSection: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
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
