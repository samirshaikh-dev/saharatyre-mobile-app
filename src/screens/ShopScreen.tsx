import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import {
  getShopOpenStatus,
  SHOP_CONFIG,
  type ShopOpenStatus,
} from "@/constants/shop";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useOptionalScrollTabBar } from "@/store/ScrollTabBarContext";
import {
  motion,
  radius,
  screenPadding,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";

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
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const scrollTabBar = useOptionalScrollTabBar();
  const [actionError, setActionError] = useState<string | null>(null);
  const [openStatus, setOpenStatus] = useState<ShopOpenStatus>(() =>
    getShopOpenStatus()
  );

  useFocusEffect(
    useCallback(() => {
      setOpenStatus(getShopOpenStatus());
      const interval = setInterval(() => {
        setOpenStatus(getShopOpenStatus());
      }, 60_000);
      return () => clearInterval(interval);
    }, [])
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
      `tel:${SHOP_CONFIG.phoneDigits}`,
      `Could not start a phone call. Dial ${SHOP_CONFIG.displayPhone}.`
    );
  };

  const handleWhatsApp = () => {
    const greeting = encodeURIComponent(
      `Hi ${SHOP_CONFIG.name} Vapi, I have a question about 2-wheeler tyres.`
    );
    void openExternal(
      `https://wa.me/${SHOP_CONFIG.whatsappDigits}?text=${greeting}`,
      `Could not open WhatsApp. Message ${SHOP_CONFIG.displayPhone}.`
    );
  };

  const handleSendSizePhoto = () => {
    const message = encodeURIComponent(
      `Hi ${SHOP_CONFIG.name} Vapi, I couldn't find my tyre size. I'm sending a photo of my tyre sidewall — please help check the right tyre and price.`
    );
    void openExternal(
      `https://wa.me/${SHOP_CONFIG.whatsappDigits}?text=${message}`,
      `Could not open WhatsApp. Send your tyre photo to ${SHOP_CONFIG.displayPhone}.`
    );
  };

  const handleDirections = () => {
    void openExternal(
      SHOP_CONFIG.mapUrl,
      `Could not open Maps. Search "${SHOP_CONFIG.name}, ${SHOP_CONFIG.city}".`
    );
  };

  const handleRateOnGoogle = () => {
    void openExternal(
      SHOP_CONFIG.googleReviewUrl,
      `Could not open Google Reviews. Search "${SHOP_CONFIG.name}, ${SHOP_CONFIG.city}" on Google.`
    );
  };

  const handleShareShop = async () => {
    setActionError(null);
    const shareMessage = [
      `${SHOP_CONFIG.name} — ${SHOP_CONFIG.city}`,
      `2-Wheeler Tyres (Bike & Scooty)`,
      `Address: ${SHOP_CONFIG.address}`,
      `Hours: ${SHOP_CONFIG.openingHours.monSat.daysLabel} ${SHOP_CONFIG.openingHours.monSat.rangeLabel} · ${SHOP_CONFIG.openingHours.sunday.daysLabel}: ${SHOP_CONFIG.openingHours.sunday.rangeLabel}`,
      `Phone / WhatsApp: ${SHOP_CONFIG.displayPhone}`,
      `Directions: ${SHOP_CONFIG.mapUrl}`,
    ].join("\n");

    try {
      await Share.share({
        title: `${SHOP_CONFIG.name}, ${SHOP_CONFIG.city}`,
        message: shareMessage,
      });
    } catch {
      setActionError("Could not open the share sheet right now.");
    }
  };

  const cardEntering = motionEnabled
    ? FadeIn.duration(motion.duration.entrance)
    : undefined;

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
        <View style={styles.brandRow}>
          <View
            style={[
              styles.logoBox,
              {
                backgroundColor: colors.logoBackdrop,
                borderColor: colors.border,
              },
            ]}
          >
            <Image
              source={logoSource}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel="SaharaTyre logo"
            />
          </View>
          <View style={styles.brandTextWrap}>
            <Text style={[typography.title, { color: colors.text }]}>
              {SHOP_CONFIG.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {SHOP_CONFIG.city}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom:
              (scrollTabBar && scrollTabBar.tabBarHeightPx > 0
                ? scrollTabBar.tabBarHeightPx
                : insets.bottom) + spacing.lg,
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
            <View style={styles.halfBtn}>
              <PrimaryButton
                label="Call"
                variant="primary"
                icon="phone"
                onPress={handleCall}
              />
            </View>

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

        {/* Shop Info Card: Live Open Status, Split Hours, Address, Phone */}
        <Animated.View
          entering={cardEntering}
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
                      : colors.textMuted,
                  },
                ]}
              >
                {openStatus.label}
              </Text>
            </View>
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
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Opening Hours
                {SHOP_CONFIG.openingHours.isPlaceholder ? " (Placeholder)" : ""}
              </Text>
              <View style={styles.hoursTable}>
                <View style={styles.hoursLine}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.hoursDay,
                      { color: colors.text },
                    ]}
                  >
                    {SHOP_CONFIG.openingHours.monSat.daysLabel}
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      { color: colors.text },
                    ]}
                  >
                    {SHOP_CONFIG.openingHours.monSat.rangeLabel}
                  </Text>
                </View>
                <View style={styles.hoursLine}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.hoursDay,
                      {
                        color: SHOP_CONFIG.openingHours.sunday.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {SHOP_CONFIG.openingHours.sunday.daysLabel}
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      tabularNums,
                      {
                        color: SHOP_CONFIG.openingHours.sunday.isClosed
                          ? colors.textMuted
                          : colors.text,
                      },
                    ]}
                  >
                    {SHOP_CONFIG.openingHours.sunday.rangeLabel}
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
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Shop Address
              </Text>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {SHOP_CONFIG.address}
              </Text>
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
                name="phone-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Phone / WhatsApp
              </Text>
              <Text
                style={[
                  typography.bodyMedium,
                  tabularNums,
                  { color: colors.text },
                ]}
              >
                {SHOP_CONFIG.displayPhone}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* "Can't find your size?" Photo Helper Card */}
        <Animated.View
          entering={cardEntering}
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
              <Text style={[typography.bodyMedium, styles.cardHeading, { color: colors.text }]}>
                Can&apos;t find your size?
              </Text>
              <Text
                style={[typography.body, { color: colors.textMuted }]}
                numberOfLines={2}
              >
                Snap the numbers printed on your tyre sidewall — we&apos;ll match it on WhatsApp.
              </Text>
            </View>
          </View>

          <PrimaryButton
            label="Send a photo on WhatsApp"
            variant="whatsapp"
            icon="camera-outline"
            onPress={handleSendSizePhoto}
          />
        </Animated.View>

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: screenPadding.compact,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md - 4,
    borderWidth: 1,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  brandTextWrap: {
    flex: 1,
  },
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
  halfBtn: {
    flex: 1,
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
