import { Image } from "expo-image";
import { memo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTheme } from "@/hooks";
import {
  radius,
  spacing,
  tabularNums,
  typography,
} from "@/theme";
import type { InquiryItem, Tyre } from "@/types/tyre";
import { formatINR, hasFixedPrice } from "@/utils/whatsapp";

interface InquiryItemRowProps {
  item: InquiryItem;
  onIncrement: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
  showDivider?: boolean;
}

function InquiryItemRowComponent({
  item,
  onIncrement,
  onDecrement,
  showDivider = false,
}: InquiryItemRowProps) {
  const { colors } = useTheme();
  const { tyre, quantity } = item;
  const isPriced = hasFixedPrice(tyre);
  const unitPrice = isPriced ? (tyre.price as number) : 0;
  const lineTotal = unitPrice * quantity;
  const isLastUnit = quantity === 1;

  return (
    <View
      style={[
        styles.row,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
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
          <AppIcon name="tire" size={32} color={colors.textMuted} />
        )}
      </View>

      {/* Right: Size, brand/model, and single-line price + stepper */}
      <View style={styles.rightCol}>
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
            {tyre.condition === "used" || tyre.condition === "remold" ? (
              <View
                style={[styles.usedBadge, { backgroundColor: colors.usedBg }]}
              >
                <Text style={[styles.usedBadgeText, { color: colors.onUsed }]}>
                  {tyre.condition === "remold" ? "Remold" : "Used"}
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            style={[
              typography.body,
              styles.brandModel,
              { color: colors.textSecondary },
            ]}
            numberOfLines={1}
          >
            {tyre.brand} {tyre.model}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceBlock}>
            {isPriced ? (
              <>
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
                {quantity > 1 ? (
                  <Text
                    style={[
                      typography.caption,
                      tabularNums,
                      styles.unitPriceText,
                      { color: colors.textMuted },
                    ]}
                  >
                    {formatINR(unitPrice)} each
                  </Text>
                ) : null}
              </>
            ) : (
              <Text
                style={[
                  typography.specPill,
                  styles.lineTotalText,
                  { color: colors.primaryText },
                ]}
              >
                Ask Price
              </Text>
            )}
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
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 2 }}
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
                styles.qtyText,
                { color: colors.text },
              ]}
            >
              {quantity}
            </Text>
            <PressableScale
              onPress={() => onIncrement(tyre)}
              haptic="light"
              hitSlop={{ top: 6, bottom: 6, left: 2, right: 6 }}
              accessibilityRole="button"
              accessibilityLabel={`Increase quantity of ${tyre.brand} ${tyre.model}`}
              style={styles.stepperBtn}
            >
              <AppIcon name="plus" size={18} color={colors.primaryText} />
            </PressableScale>
          </View>
        </View>
      </View>
    </View>
  );
}

export const InquiryItemRow = memo(InquiryItemRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm + 4,
    alignItems: "center",
  },
  imageBox: {
    width: 68,
    height: 68,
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
    gap: spacing.xs + 2,
  },
  titleBlock: {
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
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: 2,
  },
  priceBlock: {
    flexShrink: 1,
    gap: 1,
  },
  lineTotalText: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: "800",
  },
  unitPriceText: {
    fontSize: 12,
    lineHeight: 16,
  },
  stepper: {
    minHeight: 40,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  stepperBtn: {
    width: 36,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 15,
  },
});
