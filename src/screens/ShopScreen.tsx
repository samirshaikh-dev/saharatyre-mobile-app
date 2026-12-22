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
import shopFrontPhoto from "@/assets/images/sahara-tyre-vapi-industrial-estate-vapi-tyre-repair-and-services.jpg";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import {
  SHOP_TAGLINE,
  getShopOpenStatus,
  getTodayHoursSummary,
  type ShopOpenStatus,
  type TodayHoursSummary,
} from "@/constants/shop";
import { ShopScreenSkeleton } from "@/features/shop/components/ShopScreenSkeleton";
import { useTheme } from "@/hooks";
import { hasApiBaseUrl } from "@/services/api/client";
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

const DEVELOPER_CREDIT = {
  name: "Samir Shaikh",
  url: "https://samir-portfolio-dev.vercel.app/",
} as const;

interface LandmarkFirstAddress {
  landmarkLine: string;
  buildingLine: string | null;
  areaLine: string | null;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Formats a comma-separated address landmark-first so locals can locate the
 * shop at a glance, stripping redundant occurrences of the shop name.
 */
function formatLandmarkFirstAddress(
  address: string,
  shopName: string
): LandmarkFirstAddress {
  const normalizedShop = normalizeToken(shopName);
  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false;
      if (!normalizedShop) return true;
      return normalizeToken(part) !== normalizedShop;
    });

  if (parts.length < 4) {
    return {
      landmarkLine: parts.join(", ") || address,
      buildingLine: null,
      areaLine: null,
    };
  }

  const landmarkIndex = parts.findIndex((part) =>
    /\b(near|opp|opposite|behind|beside|next to)\b/i.test(part)
  );

  if (landmarkIndex >= 1 && landmarkIndex < parts.length - 1) {
    const landmarkStart = Math.max(1, landmarkIndex - 1);
    const buildingLine = parts.slice(0, landmarkStart).join(", ") || null;
    const landmarkLine = parts
      .slice(landmarkStart, landmarkIndex + 1)
      .join(", ");
    const areaLine = parts.slice(landmarkIndex + 1).join(", ") || null;
    return { landmarkLine, buildingLine, areaLine };
  }

  const third = Math.ceil(parts.length / 3);
  return {
    landmarkLine: parts.slice(0, third).join(", "),
    buildingLine: parts.slice(third, third * 2).join(", ") || null,
    areaLine: parts.slice(third * 2).join(", ") || null,
  };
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
    () => formatLandmarkFirstAddress(shopConfig.address, shopConfig.name),
    [shopConfig.address, shopConfig.name]
  );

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

  const handleOpenDeveloperPortfolio = () => {
    void openExternal(
      DEVELOPER_CREDIT.url,
      `Could not open portfolio. Visit ${DEVELOPER_CREDIT.url}.`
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

  const tabBarReserve = Math.max(
    scrollTabBar?.tabBarHeightPx ?? 0,
    84 + insets.bottom
  );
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
          {/* Compact Header: Logo + Shop Name + One-Line Tagline */}
          <View style={styles.headerRow}>
            <View
              style={[
                styles.headerLogoTile,
                {
                  backgroundColor: colors.logoBackdrop,
                  borderColor: colors.border,
                },
              ]}
            >
              <Image
                source={logoSource}
                style={styles.headerLogo}
                contentFit="contain"
                accessibilityLabel={`${shopConfig.name} logo`}
              />
            </View>
            <View style={styles.headerTextCol}>
              <Text
                accessibilityRole="header"
                style={[
                  typography.title,
                  styles.headerTitle,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                {shopConfig.name}
              </Text>
              <Text
                style={[
                  typography.caption,
                  styles.headerTagline,
                  { color: colors.textMuted },
                ]}
                numberOfLines={1}
              >
                {SHOP_TAGLINE}
              </Text>
            </View>
          </View>

          {/* Shop Front Photo + Live Open/Closed Pill */}
          <View
            style={[
              styles.photoCard,
              {
                backgroundColor: colors.backgroundSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Image
              source={shopFrontPhoto}
              style={styles.photoImage}
              contentFit="cover"
              contentPosition="top"
              accessibilityLabel={`${shopConfig.name} shop front in ${shopConfig.city}`}
            />

            <View style={styles.photoStatusOverlay}>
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
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      shadowColor: colors.neumorphicShadow,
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
                          : colors.textMuted,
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

          {/* Primary WhatsApp CTA + Outlined Call & Directions Row */}
          <View style={styles.actionsSection}>
            <PrimaryButton
              label="WhatsApp us"
              variant="whatsapp"
              icon="whatsapp"
              onPress={handleWhatsApp}
              accessibilityLabel={`Message ${shopConfig.name} on WhatsApp`}
            />

            <View style={styles.secondaryActionRow}>
              <PressableScale
                onPress={handleCall}
                accessibilityRole="button"
                accessibilityLabel={`Call ${shopConfig.name} at ${shopConfig.displayPhone}`}
                style={[
                  styles.outlinedActionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <AppIcon name="phone" size={20} color={colors.primaryText} />
                <View style={styles.callTextCol}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.outlinedActionLabel,
                      { color: colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    Call
                  </Text>
                  <Text
                    style={[
                      styles.callPhoneSubtext,
                      tabularNums,
                      { color: colors.textMuted },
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
                  styles.outlinedActionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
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
                    styles.outlinedActionLabel,
                    { color: colors.text },
                  ]}
                  numberOfLines={1}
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

          {/* Address (Landmark-First) + Collapsible Hours Card */}
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Address Block */}
            <View style={styles.addressSection}>
              <View style={styles.infoRow}>
                <View style={styles.inlineIconWrap}>
                  <AppIcon
                    name="map-marker-outline"
                    size={22}
                    color={colors.primaryText}
                  />
                </View>
                <View style={styles.addressTextCol}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.landmarkLine,
                      { color: colors.text },
                    ]}
                  >
                    {addressLines.landmarkLine}
                  </Text>
                  {addressLines.buildingLine ? (
                    <Text style={[typography.body, { color: colors.text }]}>
                      {addressLines.buildingLine}
                    </Text>
                  ) : null}
                  {addressLines.areaLine ? (
                    <Text
                      style={[typography.body, { color: colors.textMuted }]}
                    >
                      {addressLines.areaLine}
                    </Text>
                  ) : null}
                </View>
              </View>

              <PressableScale
                onPress={() => void handleCopyAddress()}
                accessibilityRole="button"
                accessibilityLabel={
                  copiedAddress
                    ? "Shop address copied to clipboard"
                    : "Copy shop address"
                }
                style={styles.copyTextBtn}
              >
                {copiedAddress ? (
                  <AppIcon name="check" size={16} color={colors.success} />
                ) : null}
                <Text
                  style={[
                    typography.caption,
                    styles.copyTextLabel,
                    {
                      color: copiedAddress
                        ? colors.success
                        : colors.primaryText,
                    },
                  ]}
                >
                  {copiedAddress ? "Copied" : "Copy address"}
                </Text>
              </PressableScale>
            </View>

            <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            />

            {/* Collapsible Hours Row */}
            <PressableScale
              onPress={handleToggleHours}
              accessibilityRole="button"
              accessibilityState={{ expanded: hoursExpanded }}
              accessibilityLabel={`Today's opening hours: ${todayHours.rangeLabel}. Tap to ${
                hoursExpanded ? "hide" : "show"
              } full week hours`}
              style={styles.hoursToggleRow}
            >
              <View style={styles.inlineIconWrap}>
                <AppIcon
                  name="clock-outline"
                  size={20}
                  color={colors.primaryText}
                />
              </View>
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
                    typography.body,
                    tabularNums,
                    styles.todayRange,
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
              <AppIcon
                name={hoursExpanded ? "chevron-up" : "chevron-down"}
                size={22}
                color={colors.textMuted}
              />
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
          </View>

          {/* Compact Footer Bar: Rate us | Share shop */}
          <View
            style={[
              styles.footerBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <PressableScale
              onPress={handleRateOnGoogle}
              accessibilityRole="button"
              accessibilityLabel="Rate SaharaTyre on Google"
              style={styles.footerBtn}
            >
              <AppIcon name="star-outline" size={20} color={colors.warning} />
              <Text
                style={[
                  typography.caption,
                  styles.footerLabel,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                Rate us
              </Text>
            </PressableScale>

            <View
              style={[
                styles.footerDivider,
                { backgroundColor: colors.border },
              ]}
            />

            <PressableScale
              onPress={() => void handleShareShop()}
              accessibilityRole="button"
              accessibilityLabel="Share SaharaTyre shop details"
              style={styles.footerBtn}
            >
              <AppIcon
                name="share-variant-outline"
                size={20}
                color={colors.primaryText}
              />
              <Text
                style={[
                  typography.caption,
                  styles.footerLabel,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                Share shop
              </Text>
            </PressableScale>
          </View>

          {/* Developer Credit CTA Card */}
          <PressableScale
            onPress={handleOpenDeveloperPortfolio}
            accessibilityRole="link"
            accessibilityLabel={`Designed and built by ${DEVELOPER_CREDIT.name}. Open portfolio`}
            style={[
              styles.developerCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.developerIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="code-tags"
                size={20}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.developerTextCol}>
              <Text
                style={[
                  typography.caption,
                  styles.developerEyebrow,
                  { color: colors.textMuted },
                ]}
              >
                Designed &amp; built by
              </Text>
              <Text
                style={[
                  typography.bodyMedium,
                  styles.developerName,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                {DEVELOPER_CREDIT.name}
              </Text>
            </View>
            <View style={styles.developerAction}>
              <Text
                style={[
                  typography.caption,
                  styles.developerActionLabel,
                  { color: colors.primaryText },
                ]}
              >
                Portfolio
              </Text>
              <AppIcon
                name="open-in-new"
                size={16}
                color={colors.primaryText}
              />
            </View>
          </PressableScale>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  headerLogoTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    padding: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLogo: {
    width: "100%",
    height: "100%",
  },
  headerTextCol: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 23,
    lineHeight: 28,
  },
  headerTagline: {
    fontSize: 14,
    lineHeight: 19,
  },
  photoCard: {
    height: 210,
    width: "100%",
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  photoStatusOverlay: {
    position: "absolute",
    left: spacing.sm + 4,
    bottom: spacing.sm + 4,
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
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  openDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  openBadgeText: {
    fontWeight: "700",
  },
  actionsSection: {
    gap: spacing.sm + 2,
  },
  secondaryActionRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  outlinedActionBtn: {
    flex: 1,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  outlinedActionLabel: {
    fontWeight: "700",
    lineHeight: 20,
  },
  callTextCol: {
    alignItems: "flex-start",
    flexShrink: 1,
  },
  callPhoneSubtext: {
    fontSize: 11.5,
    lineHeight: 14,
    fontWeight: "600",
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs + 2,
  },
  addressSection: {
    gap: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
  },
  inlineIconWrap: {
    width: 24,
    alignItems: "center",
    paddingTop: 1,
  },
  addressTextCol: {
    flex: 1,
    gap: 2,
  },
  landmarkLine: {
    fontWeight: "700",
  },
  copyTextBtn: {
    alignSelf: "flex-end",
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  copyTextLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  hoursToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    minHeight: touchTarget.minIcon + 4,
    paddingVertical: spacing.xs,
  },
  todayHoursLine: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  todayPrefix: {
    fontWeight: "700",
  },
  todayRange: {
    fontWeight: "500",
  },
  expandedHoursBox: {
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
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
  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: touchTarget.minIcon + 2,
    overflow: "hidden",
  },
  footerBtn: {
    flex: 1,
    minHeight: touchTarget.minIcon + 2,
    paddingHorizontal: spacing.sm + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
  },
  footerDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
  },
  footerLabel: {
    fontWeight: "700",
    fontSize: 14,
  },
  developerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  developerIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  developerTextCol: {
    flex: 1,
    gap: 1,
  },
  developerEyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  developerName: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  developerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  developerActionLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
});
