import { Image } from "expo-image";
import { memo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, { FadeOut, LinearTransition } from "react-native-reanimated";

import { AnimatedCounterText } from "@/components/ui/AnimatedCounterText";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useMotionEnabled, useTheme } from "@/hooks";
import {
  motion,
  radius,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
import type { InquiryItem, Tyre } from "@/types/tyre";
import { formatINR, hasFixedPrice } from "@/utils/whatsapp";

interface InquiryItemRowProps {
  item: InquiryItem;
  onIncrement: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
}

function InquiryItemRowComponent({
  item,
  onIncrement,
  onDecrement,
}: InquiryItemRowProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const { tyre, quantity } = item;
  const isPriced = hasFixedPrice(tyre);
  const unitPrice = isPriced ? (tyre.price as number) : 0;
  const lineTotal = unitPrice * quantity;
  const isLastUnit = quantity === 1;

  return (
    <Animated.View
      layout={
        motionEnabled
          ? LinearTransition.duration(motion.duration.entrance)
          : undefined
      }
      exiting={
        motionEnabled ? FadeOut.duration(motion.duration.exit) : undefined
      }
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Left: 1:1 tyre photo */}
      <View
        style={[
          styles.imageBox,
          { backgroundColor: colors.backgroundSubtle },
        ]}
      >
        {tyre.imageUrl ? (
          <Image
            source={{ uri: tyre.imageUrl }}
            style={styles.image}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <AppIcon name="tire" size={34} color={colors.textMuted} />
        )}
      </View>

      {/* Right: Size headline, brand/model, consistent prices, stepper */}
      <View style={styles.rightCol}>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <View style={styles.sizeRow}>
              <Text
                style={[
                  typography.sizeHeadline,
                  tabularNums,
                  styles.sizeText,
                  { color: colors.text },
                ]}
                numberOfLines={1}
              >
                {tyre.size}
              </Text>
              {tyre.condition === "used" ? (
                <View
                  style={[styles.usedBadge, { backgroundColor: colors.usedBg }]}
                >
                  <Text
                    style={[styles.usedBadgeText, { color: colors.onUsed }]}
                  >
                    Used
                  </Text>
                </View>
              ) : null}
            </View>

            <Text
              style={[
                typography.bodyMedium,
                styles.brandModel,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {tyre.brand} {tyre.model}
            </Text>
          </View>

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
              onPress={() => onDecrement(tyre.id)}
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
            <AnimatedCounterText
              value={quantity}
              style={[
                typography.specPill,
                tabularNums,
                styles.qtyText,
                { color: colors.text },
              ]}
            />
            <PressableScale
              onPress={() => onIncrement(tyre)}
              haptic="light"
              hitSlop={{ top: 4, bottom: 4, left: 2, right: 6 }}
              accessibilityRole="button"
              accessibilityLabel={`Increase quantity of ${tyre.brand} ${tyre.model}`}
              style={styles.stepperBtn}
            >
              <AppIcon name="plus" size={18} color={colors.primaryText} />
            </PressableScale>
          </View>
        </View>

        {/* Consistent price row: muted unit price on left, bold line total on right */}
        <View style={styles.priceRow}>
          {isPriced ? (
            <>
              <Text
                style={[
                  typography.caption,
                  tabularNums,
                  { color: colors.textMuted },
                ]}
              >
                {formatINR(unitPrice)} each
              </Text>
              <Text
                style={[
                  typography.specPill,
                  tabularNums,
                  styles.lineTotalText,
                  { color: colors.text },
                ]}
              >
                {formatINR(lineTotal)}
              </Text>
            </>
          ) : (
            <>
              <Text
                style={[typography.caption, { color: colors.textMuted }]}
              >
                WhatsApp quote
              </Text>
              <Text
                style={[
                  typography.specPill,
                  styles.lineTotalText,
                  { color: colors.primaryText },
                ]}
              >
                Ask Price
              </Text>
            </>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

export const InquiryItemRow = memo(InquiryItemRowComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm + 4,
    gap: spacing.sm + 4,
    alignItems: "center",
  },
  imageBox: {
    width: 72,
    height: 72,
    borderRadius: radius.sm + 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  rightCol: {
    flex: 1,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  sizeRow: {
    flexDirection: "row",
    alignItems: "center",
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
    lineHeight: 18,
    fontWeight: "600",
  },
  stepper: {
    minHeight: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.16,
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
  qtyText: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 15,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  lineTotalText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
  },
});
