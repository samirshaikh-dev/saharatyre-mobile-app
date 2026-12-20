import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { StatusPill } from "@/components/ui/StatusPill";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget, typography } from "@/theme";
import type { Tyre } from "@/types/tyre";
import { triggerLightHaptic } from "@/utils/haptics";
import {
  formatINR,
  getTyreSavingsPerUnit,
  hasFixedPrice,
} from "@/utils/whatsapp";

interface TyreCardProps {
  tyre: Tyre;
  quantity: number;
  onPressDetails: (tyre: Tyre) => void;
  onAdd: (tyre: Tyre) => void;
  onDecrement: (tyreId: string) => void;
}

const AnimatedView = Animated.View;

export function TyreCard({
  tyre,
  quantity,
  onPressDetails,
  onAdd,
  onDecrement,
}: TyreCardProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const addScale = useSharedValue(1);

  const addButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: addScale.value }],
  }));

  const isPriced = hasFixedPrice(tyre);
  const savings = getTyreSavingsPerUnit(tyre);
  const isAvailable = tyre.inStock;

  const triggerPop = () => {
    if (reducedMotion) return;
    addScale.set(
      withSpring(0.95, { damping: 14, stiffness: 380 }, () => {
        addScale.set(withSpring(1, { damping: 14, stiffness: 280 }));
      })
    );
  };

  const handleAddPress = () => {
    if (!isAvailable) return;
    triggerLightHaptic();
    triggerPop();
    onAdd(tyre);
  };

  const handleDecrementPress = () => {
    triggerLightHaptic();
    onDecrement(tyre.id);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: quantity > 0 ? colors.primary : colors.border,
          opacity: isAvailable ? 1 : 0.65,
        },
      ]}
    >
      <Pressable
        onPress={() => onPressDetails(tyre)}
        accessibilityRole="button"
        accessibilityLabel={`View details for ${tyre.brand} ${tyre.model} ${tyre.size}`}
        style={styles.topSection}
      >
        {/* 1:1 Tyre Photo / Tread Preview */}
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
            <View style={styles.placeholderContent}>
              <AppIcon
                name="tire"
                size={46}
                color={colors.text}
              />
              <View
                style={[
                  styles.vehicleMiniTag,
                  { backgroundColor: colors.surface },
                ]}
              >
                <AppIcon
                  name={tyre.vehicleType === "bike" ? "motorbike" : "moped"}
                  size={15}
                  color={colors.primary}
                />
              </View>
            </View>
          )}
        </View>

        {/* Core Visual Specs */}
        <View style={styles.infoCol}>
          <View style={styles.badgeRow}>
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
            style={[typography.bodyMedium, styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {tyre.brand} {tyre.model}
          </Text>

          {tyre.popularFitment ? (
            <Text
              style={[typography.caption, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {tyre.popularFitment}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            <StatusPill
              label={isAvailable ? "Ready in Vapi" : "Out of Stock"}
              tone={isAvailable ? "success" : "neutral"}
              showDot={isAvailable}
            />
            {savings > 0 ? (
              <StatusPill label={`Save ${formatINR(savings)}`} tone="warning" />
            ) : null}
          </View>
        </View>
      </Pressable>

      {/* Price + 56px Primary Action Row */}
      <View style={[styles.bottomRow, { borderTopColor: colors.border }]}>
        <View style={styles.priceCol}>
          {isPriced ? (
            <>
              <Text style={[typography.priceHero, { color: colors.text }]}>
                {formatINR(tyre.price as number)}
              </Text>
              {savings > 0 && tyre.mrp ? (
                <Text
                  style={[
                    typography.caption,
                    styles.mrpText,
                    { color: colors.textMuted },
                  ]}
                >
                  MRP {formatINR(tyre.mrp)}
                </Text>
              ) : (
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {tyre.tubeless ? "Tubeless" : "Tube-Type"} · Tap for specs
                </Text>
              )}
            </>
          ) : (
            <View style={styles.askPriceWrap}>
              <StatusPill label="Ask Price" tone="primary" />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Instant WhatsApp quote
              </Text>
            </View>
          )}
        </View>

        {quantity === 0 ? (
          <AnimatedView style={addButtonAnimatedStyle}>
            <Pressable
              onPress={handleAddPress}
              disabled={!isAvailable}
              accessibilityRole="button"
              accessibilityLabel={`Add ${tyre.brand} ${tyre.model} to inquiry`}
              style={({ pressed }) => [
                styles.addButton,
                {
                  backgroundColor: !isAvailable
                    ? colors.outOfStock
                    : pressed
                      ? colors.primaryPressed
                      : colors.primary,
                },
              ]}
            >
              <AppIcon name="plus" size={22} color={colors.onPrimary} />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.addLabel,
                  { color: colors.onPrimary },
                ]}
              >
                Add
              </Text>
            </Pressable>
          </AnimatedView>
        ) : (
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
              onPress={handleDecrementPress}
              accessibilityRole="button"
              accessibilityLabel={`Decrease quantity of ${tyre.brand} ${tyre.model}`}
              style={styles.stepperBtn}
            >
              <AppIcon name="minus" size={22} color={colors.primary} />
            </Pressable>
            <Text
              style={[
                typography.specPill,
                styles.stepperCount,
                { color: colors.text },
              ]}
            >
              {quantity}
            </Text>
            <Pressable
              onPress={handleAddPress}
              accessibilityRole="button"
              accessibilityLabel={`Increase quantity of ${tyre.brand} ${tyre.model}`}
              style={styles.stepperBtn}
            >
              <AppIcon name="plus" size={22} color={colors.primary} />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  topSection: {
    flexDirection: "row",
    padding: spacing.md,
    gap: spacing.md,
  },
  imageBox: {
    width: 96,
    height: 96,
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
  vehicleMiniTag: {
    position: "absolute",
    bottom: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCol: {
    flex: 1,
    gap: 6,
    justifyContent: "center",
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  sizePill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  title: {
    fontWeight: "700",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  priceCol: {
    flex: 1,
    gap: 2,
  },
  mrpText: {
    textDecorationLine: "line-through",
  },
  askPriceWrap: {
    gap: 4,
  },
  addButton: {
    minHeight: touchTarget.primaryCtaHeight,
    minWidth: 112,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addLabel: {
    fontWeight: "700",
  },
  stepper: {
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.full,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
  },
  stepperBtn: {
    width: touchTarget.minIcon,
    height: touchTarget.primaryCtaHeight,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperCount: {
    minWidth: 28,
    textAlign: "center",
  },
});
