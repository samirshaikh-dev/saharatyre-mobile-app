import { Image } from "expo-image";
import { memo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import { AnimatedCounterText } from "@/components/ui/AnimatedCounterText";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import {
  getStaggerDelay,
  motion,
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
} from "@/utils/whatsapp";

interface TyreCardProps {
  tyre: Tyre;
  quantity: number;
  /** Optional list index used for capped entrance stagger on first mount / filter change. */
  index?: number;
  /** Set true to enable entrance FadeInDown animation (disabled during normal scroll). */
  animateEntrance?: boolean;
  onPressDetails: (tyre: Tyre) => void;
  onAdd: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
}

function TyreCardComponent({
  tyre,
  quantity,
  index = 0,
  animateEntrance = false,
  onPressDetails,
  onAdd,
  onDecrement,
}: TyreCardProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();

  const isPriced = hasFixedPrice(tyre);
  const savings = getTyreSavingsPerUnit(tyre);
  const isAvailable = tyre.inStock;
  const offerLabel =
    savings > 0
      ? `Save ${formatINR(savings)}`
      : tyre.offerText?.trim() || null;

  const handleAddPress = () => {
    if (!isAvailable) return;
    onAdd(tyre);
  };

  const handleDecrementPress = () => {
    onDecrement(tyre.id);
  };

  const cardEntering =
    animateEntrance && index <= motion.stagger.maxIndex
      ? motionEnabled
        ? FadeInDown.duration(motion.duration.entrance).delay(
            getStaggerDelay(index)
          )
        : FadeIn.duration(motion.duration.tap)
      : undefined;

  const cardLayout = motionEnabled
    ? LinearTransition.duration(motion.duration.entrance)
    : undefined;

  const actionLayout = motionEnabled
    ? LinearTransition.duration(motion.duration.tap)
    : undefined;

  return (
    <Animated.View
      entering={cardEntering}
      layout={cardLayout}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: quantity > 0 ? colors.primary : colors.border,
          opacity: isAvailable ? 1 : 0.6,
        },
      ]}
    >
      {/* Left: 108x108 square photo with corner stock dot */}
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

        <View
          style={[
            styles.stockCornerPill,
            {
              backgroundColor: isAvailable
                ? colors.stockReadyBg
                : colors.stockOutBg,
            },
          ]}
        >
          {isAvailable ? (
            <View
              style={[
                styles.stockDot,
                { backgroundColor: colors.stockReadyDot },
              ]}
            />
          ) : null}
          <Text
            style={[
              styles.stockCornerText,
              {
                color: isAvailable ? colors.onStockReady : colors.onStockOut,
              },
            ]}
          >
            {isAvailable ? "Ready" : "Out"}
          </Text>
        </View>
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
          <View style={styles.headlineRow}>
            <Text style={[typography.sizeHeadline, styles.sizeText, { color: colors.text }]}>
              {tyre.size}
            </Text>
            {tyre.condition === "used" ? (
              <View
                style={[styles.usedBadge, { backgroundColor: colors.usedBg }]}
              >
                <Text style={[styles.usedBadgeText, { color: colors.onUsed }]}>
                  Used
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            style={[styles.brandModel, { color: colors.text }]}
            numberOfLines={1}
          >
            {tyre.brand} {tyre.model}
          </Text>

          {tyre.popularFitment ? (
            <Text
              style={[styles.fitsLine, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              <Text style={styles.fitsLabel}>Fits: </Text>
              {tyre.popularFitment}
            </Text>
          ) : (
            <Text
              style={[styles.fitsLine, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {tyre.tubeless ? "Tubeless" : "Tube-Type"}
            </Text>
          )}
        </PressableScale>

        {/* Price + MRP + Save tag + Add / Stepper */}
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
              <View style={styles.askPriceWrap}>
                <Text
                  style={[styles.askPriceText, { color: colors.primaryText }]}
                >
                  Ask Price
                </Text>
                <Text
                  style={[styles.subPriceNote, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  WhatsApp quote
                </Text>
              </View>
            )}
          </View>

          <Animated.View layout={actionLayout}>
            {quantity === 0 ? (
              <Animated.View
                key="add"
                entering={
                  motionEnabled
                    ? FadeIn.duration(motion.duration.tap)
                    : undefined
                }
                exiting={
                  motionEnabled
                    ? FadeOut.duration(motion.duration.tap)
                    : undefined
                }
              >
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
              </Animated.View>
            ) : (
              <Animated.View
                key="stepper"
                entering={
                  motionEnabled
                    ? FadeIn.duration(motion.duration.tap)
                    : undefined
                }
                exiting={
                  motionEnabled
                    ? FadeOut.duration(motion.duration.tap)
                    : undefined
                }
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
                <AnimatedCounterText
                  value={quantity}
                  style={[
                    typography.specPill,
                    styles.stepperCount,
                    { color: colors.text },
                  ]}
                />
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
              </Animated.View>
            )}
          </Animated.View>
        </View>
      </View>
    </Animated.View>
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
  stockCornerPill: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stockCornerText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    letterSpacing: 0.1,
  },
  rightCol: {
    flex: 1,
    justifyContent: "space-between",
    gap: 8,
  },
  infoBlock: {
    gap: 2,
  },
  headlineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  sizeText: {
    flexShrink: 1,
  },
  usedBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm - 2,
  },
  usedBadgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
  },
  brandModel: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
  },
  fitsLine: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: "500",
    marginTop: 1,
  },
  fitsLabel: {
    fontWeight: "700",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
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
  askPriceWrap: {
    gap: 1,
  },
  askPriceText: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "800",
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
