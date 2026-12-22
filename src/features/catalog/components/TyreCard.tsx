import { Image } from "expo-image";
import { memo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTheme } from "@/hooks";
import { logQuoteInquiry } from "@/services/inquiryApi";
import { useShopConfig } from "@/store";
import {
  radius,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
import type { Tyre } from "@/types/tyre";
import {
  formatINR,
  getTyreSavingsPerUnit,
  hasFixedPrice,
  openAskPriceWhatsApp,
} from "@/utils/whatsapp";

interface TyreCardProps {
  tyre: Tyre;
  quantity: number;
  onPressDetails: (tyre: Tyre) => void;
  onAdd: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
}

const ACTION_CONTROL_WIDTH = 116;

function formatFitmentLine(
  popularFitment: string,
  vehicleType: Tyre["vehicleType"]
): string {
  const models = popularFitment
    .split(/[·,]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (models.length > 5) {
    return vehicleType === "scooty" ? "Fits many scooters" : "Fits many bikes";
  }

  if (models.length > 2) {
    return `${models[0]} · ${models[1]} +${models.length - 2}`;
  }

  return models.join(" · ");
}

function TyreCardComponent({
  tyre,
  quantity,
  onPressDetails,
  onAdd,
  onDecrement,
}: TyreCardProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();

  const isPriced = hasFixedPrice(tyre);
  const savings = getTyreSavingsPerUnit(tyre);
  const isAvailable = tyre.inStock;
  const isLastUnit = quantity === 1;
  const offerLabel =
    savings > 0
      ? `Save ${formatINR(savings)}`
      : tyre.offerText?.trim() || null;
  const fitmentText = tyre.popularFitment
    ? formatFitmentLine(tyre.popularFitment, tyre.vehicleType)
    : null;

  const handleAddPress = () => {
    if (!isAvailable) return;
    onAdd(tyre);
  };

  const handleDecrementPress = () => {
    onDecrement(tyre.id);
  };

  const handleAskPricePress = () => {
    if (!isAvailable) return;
    logQuoteInquiry({
      type: "ask_price",
      tyreId: tyre.id,
      sourceScreen: "catalog_card",
    });
    void openAskPriceWhatsApp(tyre, {
      shopName: shopConfig.name,
      whatsappDigits: shopConfig.whatsappDigits,
    });
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: quantity > 0 ? colors.primary : colors.border,
          opacity: isAvailable ? 1 : 0.6,
        },
      ]}
    >
      {/* Top section: Bigger 120x120 photo + Size, Brand/Model, Fitment */}
      <View style={styles.topSection}>
        <PressableScale
          onPress={() => onPressDetails(tyre)}
          disabled={!isAvailable}
          accessibilityRole="button"
          accessibilityLabel={`View details for ${tyre.size} ${tyre.brand} ${tyre.model}`}
          style={[styles.imageBox, { backgroundColor: colors.backgroundSubtle }]}
        >
          {tyre.imageUrl ? (
            <Image
              source={{ uri: tyre.imageUrl }}
              style={styles.image}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={styles.placeholderContent}>
              <AppIcon name="tire" size={54} color={colors.text} />
            </View>
          )}
        </PressableScale>

        <PressableScale
          onPress={() => onPressDetails(tyre)}
          disabled={!isAvailable}
          accessibilityRole="button"
          accessibilityLabel={`Specs for ${tyre.size} ${tyre.brand} ${tyre.model}`}
          style={styles.infoBlock}
        >
          <Text
            style={[
              typography.sizeHeadline,
              styles.sizeText,
              { color: colors.text },
            ]}
            numberOfLines={1}
          >
            {tyre.size}
          </Text>

          <Text
            style={[styles.brandModel, { color: colors.text }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.25}
          >
            {tyre.brand} {tyre.model}
          </Text>

          <Text
            style={[styles.fitsLine, { color: colors.textSecondary }]}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            {fitmentText ?? (tyre.tubeless ? "Tubeless" : "Tube-Type")}
          </Text>
        </PressableScale>
      </View>

      {/* Hairline divider */}
      <View
        style={[styles.divider, { backgroundColor: colors.border }]}
        accessible={false}
      />

      {/* Bottom section: Price/MRP + Save on left, fixed-size Add / Stepper on right */}
      <View style={styles.bottomSection}>
        <View style={styles.priceCol}>
          {isPriced ? (
            <>
              <View style={styles.priceTopRow}>
                <Text
                  style={[
                    typography.priceCard,
                    styles.priceText,
                    { color: colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {formatINR(tyre.price as number)}
                </Text>
                {savings > 0 && tyre.mrp ? (
                  <Text
                    style={[
                      styles.mrpText,
                      tabularNums,
                      { color: colors.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {formatINR(tyre.mrp)}
                  </Text>
                ) : null}
              </View>

              {offerLabel ? (
                <View
                  style={[
                    styles.savingsBadge,
                    { backgroundColor: colors.savingsBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.savingsText,
                      tabularNums,
                      { color: colors.onSavings },
                    ]}
                    numberOfLines={1}
                  >
                    {offerLabel}
                  </Text>
                </View>
              ) : (
                <Text
                  style={[styles.subPriceNote, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {tyre.tubeless ? "Tubeless" : "Tube-Type"}
                </Text>
              )}
            </>
          ) : (
            <Text style={[styles.askPriceText, { color: colors.primaryText }]}>
              Ask Price
            </Text>
          )}
        </View>

        <View style={styles.actionSlot}>
          {!isPriced ? (
            <PressableScale
              onPress={handleAskPricePress}
              disabled={!isAvailable}
              accessibilityRole="button"
              accessibilityLabel={`Ask price for ${tyre.brand} ${tyre.model} ${tyre.size} on WhatsApp`}
              style={[
                styles.askWhatsappBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: !isAvailable
                    ? colors.outOfStock
                    : colors.whatsapp,
                },
              ]}
            >
              <AppIcon
                name="whatsapp"
                size={18}
                color={!isAvailable ? colors.outOfStock : colors.whatsapp}
              />
              <Text
                style={[
                  styles.askWhatsappLabel,
                  {
                    color: !isAvailable ? colors.outOfStock : colors.whatsapp,
                  },
                ]}
                numberOfLines={1}
              >
                Ask on WhatsApp
              </Text>
            </PressableScale>
          ) : quantity === 0 ? (
            <PressableScale
              onPress={handleAddPress}
              disabled={!isAvailable}
              haptic="light"
              accessibilityRole="button"
              accessibilityLabel={`Add ${tyre.size} ${tyre.brand} ${tyre.model} to bag`}
              style={[
                styles.addButton,
                {
                  backgroundColor: !isAvailable
                    ? colors.outOfStock
                    : colors.primary,
                },
              ]}
            >
              <AppIcon name="plus" size={18} color={colors.onPrimary} />
              <Text style={[styles.addLabel, { color: colors.onPrimary }]}>
                Add
              </Text>
            </PressableScale>
          ) : (
            <View
              style={[
                styles.stepper,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                  shadowColor: colors.neumorphicShadow,
                },
              ]}
            >
              <PressableScale
                onPress={handleDecrementPress}
                haptic="light"
                hitSlop={{ top: 4, bottom: 4, left: 6, right: 2 }}
                accessibilityRole="button"
                accessibilityLabel={
                  isLastUnit
                    ? `Remove ${tyre.brand} ${tyre.model} from bag`
                    : `Decrease quantity of ${tyre.brand} ${tyre.model}`
                }
                style={styles.stepperBtn}
              >
                <AppIcon
                  name={isLastUnit ? "trash-can-outline" : "minus"}
                  size={18}
                  color={isLastUnit ? colors.danger : colors.primaryText}
                />
              </PressableScale>
              <Text
                style={[
                  typography.specPill,
                  tabularNums,
                  styles.stepperCount,
                  { color: colors.text },
                ]}
              >
                {quantity}
              </Text>
              <PressableScale
                onPress={handleAddPress}
                haptic="light"
                hitSlop={{ top: 4, bottom: 4, left: 2, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel={`Increase quantity of ${tyre.brand} ${tyre.model}`}
                style={styles.stepperBtn}
              >
                <AppIcon name="plus" size={18} color={colors.primaryText} />
              </PressableScale>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

export const TyreCard = memo(TyreCardComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  topSection: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  imageBox: {
    width: 120,
    height: 120,
    borderRadius: radius.md - 4,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholderContent: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  infoBlock: {
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  sizeText: {
    flexShrink: 1,
  },
  brandModel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  fitsLine: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "400",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 12,
  },
  bottomSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  priceCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  priceTopRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  priceText: {
    flexShrink: 0,
  },
  savingsBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savingsText: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
  },
  mrpText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "500",
    textDecorationLine: "line-through",
    flexShrink: 1,
  },
  subPriceNote: {
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: "500",
  },
  askPriceText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
  },
  actionSlot: {
    flexShrink: 0,
  },
  askWhatsappBtn: {
    height: touchTarget.minIcon,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  askWhatsappLabel: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "700",
  },
  addButton: {
    width: ACTION_CONTROL_WIDTH,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addLabel: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: "700",
  },
  stepper: {
    width: ACTION_CONTROL_WIDTH,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.18,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  stepperBtn: {
    width: 40,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperCount: {
    flex: 1,
    textAlign: "center",
    fontSize: 15,
  },
});
