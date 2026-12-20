import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { StatusPill } from "@/components/ui/StatusPill";
import { DEFAULT_FITTING_FEE_INR } from "@/constants/shop";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import type { InquiryItem, Tyre } from "@/types/tyre";
import { triggerLightHaptic, triggerSelectionHaptic } from "@/utils/haptics";
import { formatINR, hasFixedPrice } from "@/utils/whatsapp";

interface InquiryItemRowProps {
  item: InquiryItem;
  qualifiesForFreeFitting: boolean;
  onIncrement: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
  onToggleFitting: (tyreId: string) => void;
}

export function InquiryItemRow({
  item,
  qualifiesForFreeFitting,
  onIncrement,
  onDecrement,
  onToggleFitting,
}: InquiryItemRowProps) {
  const { colors } = useTheme();
  const { tyre, quantity, includeFitting } = item;
  const isPriced = hasFixedPrice(tyre);
  const fittingFee = tyre.fittingFee ?? DEFAULT_FITTING_FEE_INR;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.info}>
          <View style={styles.pillRow}>
            <View
              style={[
                styles.sizePill,
                { backgroundColor: colors.backgroundSubtle },
              ]}
            >
              <Text style={[typography.specPill, { color: colors.text }]}>
                {tyre.size}
              </Text>
            </View>
            <StatusPill
              label={tyre.condition === "used" ? "Tested Used" : "New"}
              tone={tyre.condition === "used" ? "warning" : "primary"}
            />
          </View>

          <Text
            style={[typography.bodyMedium, styles.name, { color: colors.text }]}
          >
            {tyre.brand} {tyre.model}
          </Text>

          {isPriced ? (
            <Text style={[typography.specPill, { color: colors.text }]}>
              {formatINR((tyre.price as number) * quantity)}
              {quantity > 1 ? (
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {" "}
                  ({formatINR(tyre.price as number)} each)
                </Text>
              ) : null}
            </Text>
          ) : (
            <StatusPill label="Ask Price" tone="primary" />
          )}
        </View>

        <View
          style={[
            styles.stepper,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.primary,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onDecrement(tyre.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Decrease quantity of ${tyre.brand} ${tyre.model}`}
            style={styles.stepperBtn}
          >
            <AppIcon name="minus" size={20} color={colors.primary} />
          </Pressable>
          <Text
            style={[
              typography.specPill,
              styles.qtyText,
              { color: colors.text },
            ]}
          >
            {quantity}
          </Text>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onIncrement(tyre);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Increase quantity of ${tyre.brand} ${tyre.model}`}
            style={styles.stepperBtn}
          >
            <AppIcon name="plus" size={20} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {/* One-tap Fitting Toggle */}
      <Pressable
        onPress={() => {
          triggerSelectionHaptic();
          onToggleFitting(tyre.id);
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: includeFitting }}
        style={[
          styles.fittingToggle,
          {
            backgroundColor: includeFitting
              ? colors.accentSoft
              : colors.background,
            borderColor: includeFitting ? colors.primary : colors.border,
          },
        ]}
      >
        <AppIcon
          name={includeFitting ? "check-circle" : "wrench-outline"}
          size={18}
          color={includeFitting ? colors.primary : colors.textMuted}
        />
        <Text
          style={[
            typography.caption,
            styles.fittingLabel,
            { color: includeFitting ? colors.text : colors.textMuted },
          ]}
        >
          {includeFitting
            ? qualifiesForFreeFitting
              ? "Shop Fitting included (FREE)"
              : `Shop Fitting included (+${formatINR(fittingFee * quantity)})`
            : qualifiesForFreeFitting
              ? "Add Free Shop Fitting"
              : `Add Shop Fitting (+${formatINR(fittingFee)}/tyre)`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  info: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 150,
    gap: 6,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  sizePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  name: {
    fontWeight: "700",
  },
  stepper: {
    minHeight: touchTarget.minIcon,
    borderRadius: radius.full,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
  },
  stepperBtn: {
    width: touchTarget.minIcon - 4,
    height: touchTarget.minIcon,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    minWidth: 24,
    textAlign: "center",
  },
  fittingToggle: {
    minHeight: 40,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  fittingLabel: {
    fontWeight: "600",
  },
});
