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

function formatFitmentLine(
  popularFitment: string,
  vehicleType: Tyre["vehicleType"]
): { hasPrefix: boolean; text: string } {
  const models = popularFitment
    .split(/[·,]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (models.length > 5) {
    return {
      hasPrefix: false,
      text: vehicleType === "scooty" ? "Fits many scooters" : "Fits many bikes",
    };
  }

  if (models.length > 2) {
    return {
      hasPrefix: true,
      text: `${models[0]} · ${models[1]} +${models.length - 2}`,
    };
  }

  return {
    hasPrefix: true,
    text: models.join(" · "),
  };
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
  const offerLabel =
    savings > 0
      ? `Save ${formatINR(savings)}`
      : tyre.offerText?.trim() || null;
  const fitment = tyre.popularFitment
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
      {/* Left: 108x108 square photo */}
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
            <AppIcon name="tire" size={48} color={colors.text} />
          </View>
        )}
      </PressableScale>

      {/* Right: Size -> Brand & Model -> Fits -> Price + MRP/Save + Add/Stepper */}
      <View style={styles.rightCol}>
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

          {fitment ? (
            <Text
              style={[styles.fitsLine, { color: colors.textSecondary }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.25}
            >
              {fitment.hasPrefix ? (
                <Text style={styles.fitsLabel}>Fits: </Text>
              ) : null}
              {fitment.text}
            </Text>
          ) : (
            <Text
              style={[styles.fitsLine, { color: colors.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
            >
              {tyre.tubeless ? "Tubeless" : "Tube-Type"}
            </Text>
          )}
        </PressableScale>

        {/* Price + MRP + Save tag + Add / Stepper / Ask on WhatsApp */}
        <View style={styles.bottomRow}>
          <View style={styles.priceCol}>
            {isPriced ? (
              <>
                <View style={styles.priceTopRow}>
                  <Text
                    style={[
                      typography.priceHero,
                      styles.priceText,
                      { color: colors.text },
                    ]}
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
              <Text
                style={[styles.askPriceText, { color: colors.primaryText }]}
              >
                Ask Price
              </Text>
            )}
          </View>

          <View>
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
                      color: !isAvailable
                        ? colors.outOfStock
                        : colors.whatsapp,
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
                  accessibilityLabel={`Decrease quantity of ${tyre.brand} ${tyre.model}`}
                  style={styles.stepperBtn}
                >
                  <AppIcon name="minus" size={18} color={colors.primaryText} />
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
    </View>
  );
}

export const TyreCard = memo(TyreCardComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 10,
    gap: 10,
    alignItems: "center",
    minHeight: 148,
  },
  imageBox: {
    width: 108,
    height: 108,
    borderRadius: radius.md - 4,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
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
  rightCol: {
    flex: 1,
    justifyContent: "space-between",
    gap: 8,
  },
  infoBlock: {
    gap: 2,
  },
  sizeText: {
    flexShrink: 1,
  },
  brandModel: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
  },
  fitsLine: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400",
    marginTop: 1,
  },
  fitsLabel: {
    fontWeight: "600",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  priceCol: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 88,
    gap: 3,
  },
  priceTopRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    columnGap: 6,
  },
  priceText: {
    flexShrink: 1,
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
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    textDecorationLine: "line-through",
  },
  subPriceNote: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  askPriceText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
  },
  askWhatsappBtn: {
    minHeight: touchTarget.primaryCtaHeight,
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
    minHeight: touchTarget.minIcon,
    minWidth: 78,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
  },
  stepper: {
    minHeight: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.22,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  stepperBtn: {
    width: 36,
    minHeight: touchTarget.minIcon,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperCount: {
    minWidth: 26,
    textAlign: "center",
    fontSize: 15,
  },
});
