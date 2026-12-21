import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { useMotionEnabled, useTheme } from "@/hooks";
import { logQuoteInquiry } from "@/services/inquiryApi";
import { fetchTyreById } from "@/services/tyreApi";
import { useShopConfig } from "@/store";
import {
  haptics,
  motion,
  radius,
  spacing,
  touchTarget,
  typography,
} from "@/theme";
import type { Tyre, TyrePosition } from "@/types/tyre";
import {
  formatINR,
  hasFixedPrice,
  openAskPriceWhatsApp,
} from "@/utils/whatsapp";

interface TyreDetailSheetProps {
  tyre: Tyre | null;
  quantity: number;
  includeFitting: boolean;
  qualifiesForFreeFitting: boolean;
  onClose: () => void;
  onUpdateItem: (tyre: Tyre, quantity: number, includeFitting: boolean) => void;
}

function getPositionLabel(position: TyrePosition): string {
  switch (position) {
    case "front":
      return "Front";
    case "rear":
      return "Rear";
    case "front_rear":
      return "Front / Rear";
  }
}

export function TyreDetailSheet(props: TyreDetailSheetProps) {
  if (!props.tyre) return null;
  return <TyreDetailSheetInner key={props.tyre.id} {...props} tyre={props.tyre} />;
}

interface TyreDetailSheetInnerProps extends Omit<TyreDetailSheetProps, "tyre"> {
  tyre: Tyre;
}

function TyreDetailSheetInner({
  tyre,
  quantity,
  includeFitting,
  qualifiesForFreeFitting,
  onClose,
  onUpdateItem,
}: TyreDetailSheetInnerProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const [liveTyre, setLiveTyre] = useState<Tyre>(tyre);
  const [isRemoved, setIsRemoved] = useState(false);
  const [specsExpanded, setSpecsExpanded] = useState(false);
  const [localFitting, setLocalFitting] = useState(includeFitting);

  // Open immediately with cached tyre, then silently reconcile with GET /api/tyres/:id
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void fetchTyreById(tyre.id, controller.signal).then((result) => {
      if (!active) return;
      if (result.status === "ok") {
        setLiveTyre(result.tyre);
        setIsRemoved(false);
      } else if (result.status === "not_found") {
        setIsRemoved(true);
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [tyre.id]);

  const isPriced = hasFixedPrice(liveTyre);
  const isAvailable = !isRemoved && liveTyre.inStock;
  const fittingFee =
    liveTyre.fittingFee ?? shopConfig.perks.defaultFittingFeeInr;
  const freeFittingThreshold = shopConfig.perks.freeFittingTyreThreshold;
  const hasFreeFittingPerk =
    typeof freeFittingThreshold === "number" && freeFittingThreshold > 0;
  const specs = liveTyre.specs;

  const conditionLabel =
    liveTyre.condition === "used"
      ? "Tested Used"
      : liveTyre.condition === "remold"
        ? "Remold"
        : "New";

  const handleToggleFitting = (nextValue: boolean) => {
    setLocalFitting(nextValue);
    if (quantity > 0 && isAvailable) {
      onUpdateItem(liveTyre, quantity, nextValue);
    }
  };

  const handleIncrement = () => {
    if (!isAvailable) return;
    haptics.light();
    onUpdateItem(liveTyre, Math.min(quantity + 1, 10), localFitting);
  };

  const handleDecrement = () => {
    haptics.light();
    onUpdateItem(liveTyre, Math.max(quantity - 1, 0), localFitting);
  };

  const handleAddFirst = () => {
    if (!isAvailable) return;
    onUpdateItem(liveTyre, 1, localFitting);
  };

  const handleAskPrice = () => {
    logQuoteInquiry({
      type: "ask_price",
      tyreId: liveTyre.id,
      sourceScreen: "tyre_detail_sheet",
    });
    void openAskPriceWhatsApp(liveTyre, {
      shopName: shopConfig.name,
      whatsappDigits: shopConfig.whatsappDigits,
    });
  };

  return (
    <Modal
      visible={Boolean(tyre)}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View
        entering={FadeIn.duration(motion.duration.tap)}
        style={[styles.backdrop, { backgroundColor: colors.modalBackdrop }]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close tyre details"
        />

        <Animated.View
          entering={
            motionEnabled
              ? SlideInDown.duration(motion.duration.entrance)
              : FadeIn.duration(motion.duration.tap)
          }
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              paddingBottom: Math.max(insets.bottom, spacing.lg),
            },
          ]}
        >
          {/* Sheet Handle & Header */}
          <View style={styles.handleWrap}>
            <View
              style={[styles.handle, { backgroundColor: colors.border }]}
            />
          </View>

          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <Text style={[typography.title, { color: colors.text }]}>
                {liveTyre.brand} {liveTyre.model}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {liveTyre.popularFitment ??
                  (liveTyre.vehicleType === "bike"
                    ? "Bike Tyre"
                    : "Scooty Tyre")}
              </Text>
            </View>
            <PressableScale
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close details"
              style={[
                styles.closeButton,
                { backgroundColor: colors.backgroundSubtle },
              ]}
            >
              <AppIcon name="close" size={22} color={colors.text} />
            </PressableScale>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Tread Preview */}
            <View
              style={[
                styles.treadHero,
                { backgroundColor: colors.backgroundSubtle },
              ]}
            >
              {liveTyre.imageUrl ? (
                <Image
                  source={{ uri: liveTyre.imageUrl }}
                  style={styles.heroImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.heroPlaceholder}>
                  <AppIcon name="tire" size={76} color={colors.text} />
                  <Text
                    style={[
                      typography.specPill,
                      { color: colors.primary, marginTop: spacing.xs },
                    ]}
                  >
                    {liveTyre.size}
                  </Text>
                </View>
              )}
            </View>

            {/* Tags Row: Size, Front/Rear, Tubeless, Condition */}
            <View style={styles.tagsRow}>
              <View
                style={[
                  styles.sizeTag,
                  { backgroundColor: colors.backgroundSubtle },
                ]}
              >
                <Text style={[typography.specPill, { color: colors.text }]}>
                  {liveTyre.size}
                </Text>
              </View>
              <StatusPill
                label={getPositionLabel(liveTyre.position)}
                tone="neutral"
              />
              <StatusPill
                label={liveTyre.tubeless ? "Tubeless" : "Tube-Type"}
                tone="primary"
              />
              <StatusPill
                label={conditionLabel}
                tone={liveTyre.condition === "new" ? "success" : "warning"}
              />
            </View>

            {/* Price Row */}
            <View
              style={[
                styles.priceCard,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Vapi Shop Price
                </Text>
                {isPriced ? (
                  <Text style={[typography.priceHero, { color: colors.text }]}>
                    {formatINR(liveTyre.price as number)}
                  </Text>
                ) : (
                  <View style={styles.askPricePad}>
                    <StatusPill label="Ask Price" tone="primary" />
                  </View>
                )}
              </View>
              <StatusPill
                label={
                  isRemoved
                    ? "Unavailable"
                    : liveTyre.inStock
                      ? "Ready in Vapi"
                      : "Out of Stock"
                }
                tone={isAvailable ? "success" : "neutral"}
                showDot={isAvailable}
              />
            </View>

            {/* Fitting Add-On Toggle */}
            <PressableScale
              onPress={() => handleToggleFitting(!localFitting)}
              accessibilityRole="switch"
              accessibilityState={{ checked: localFitting }}
              style={[
                styles.fittingRow,
                {
                  backgroundColor: localFitting
                    ? colors.accentSoft
                    : colors.background,
                  borderColor: localFitting ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={styles.fittingLeft}>
                <AppIcon
                  name="wrench-outline"
                  size={22}
                  color={colors.primary}
                />
                <View style={styles.fittingTextWrap}>
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.text },
                    ]}
                  >
                    Shop Fitting Add-On
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {qualifiesForFreeFitting && hasFreeFittingPerk
                      ? `Free with ${freeFittingThreshold}+ tyres in Vapi`
                      : hasFreeFittingPerk
                        ? `+${formatINR(fittingFee)} per tyre (Free on ${freeFittingThreshold}+ tyres)`
                        : `+${formatINR(fittingFee)} per tyre`}
                  </Text>
                </View>
              </View>
              <Switch
                value={localFitting}
                onValueChange={handleToggleFitting}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </PressableScale>

            {/* Collapsed Technical Specs (DOT / CPKM) */}
            {specs ? (
              <View
                style={[
                  styles.specsBox,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <PressableScale
                  onPress={() => {
                    setSpecsExpanded((prev) => !prev);
                  }}
                  accessibilityRole="button"
                  style={styles.specsHeader}
                >
                  <View style={styles.specsTitleRow}>
                    <AppIcon
                      name="shield-check-outline"
                      size={18}
                      color={colors.textMuted}
                    />
                    <Text
                      style={[typography.bodyMedium, { color: colors.text }]}
                    >
                      Technical Specs (DOT / CPKM)
                    </Text>
                  </View>
                  <AppIcon
                    name={specsExpanded ? "chevron-up" : "chevron-down"}
                    size={22}
                    color={colors.textMuted}
                  />
                </PressableScale>

                {specsExpanded ? (
                  <View
                    style={[
                      styles.specsBody,
                      { borderTopColor: colors.border },
                    ]}
                  >
                    {specs.dotCode ? (
                      <SpecRow label="DOT Batch" value={specs.dotCode} />
                    ) : null}
                    {specs.cpkmEstimate ? (
                      <SpecRow label="Est. CPKM" value={specs.cpkmEstimate} />
                    ) : null}
                    {specs.loadSpeedIndex ? (
                      <SpecRow
                        label="Load / Speed"
                        value={specs.loadSpeedIndex}
                      />
                    ) : null}
                    {specs.warranty ? (
                      <SpecRow label="Warranty" value={specs.warranty} />
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Quantity Stepper / Add Action / Ask on WhatsApp */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            {!isPriced ? (
              <PrimaryButton
                variant="whatsapp"
                label="Ask on WhatsApp"
                icon="whatsapp"
                disabled={isRemoved}
                onPress={handleAskPrice}
                style={styles.fullWidthBtn}
              />
            ) : quantity === 0 ? (
              <PrimaryButton
                label="+ Add to Inquiry"
                icon="plus"
                haptic="light"
                disabled={!isAvailable}
                onPress={handleAddFirst}
                style={styles.fullWidthBtn}
              />
            ) : (
              <View style={styles.footerStepperRow}>
                <View
                  style={[
                    styles.stepper,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <PressableScale
                    onPress={handleDecrement}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease quantity"
                    style={styles.stepperBtn}
                  >
                    <AppIcon name="minus" size={22} color={colors.primary} />
                  </PressableScale>
                  <Text
                    style={[
                      typography.specPill,
                      styles.stepperQty,
                      { color: colors.text },
                    ]}
                  >
                    {quantity}
                  </Text>
                  <PressableScale
                    onPress={handleIncrement}
                    accessibilityRole="button"
                    accessibilityLabel="Increase quantity"
                    style={styles.stepperBtn}
                  >
                    <AppIcon name="plus" size={22} color={colors.primary} />
                  </PressableScale>
                </View>

                <PrimaryButton
                  label="Done"
                  onPress={onClose}
                  style={styles.doneBtn}
                />
              </View>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.specRow}>
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        {label}
      </Text>
      <Text
        style={[
          typography.caption,
          styles.specValue,
          { color: colors.text },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: "88%",
    paddingHorizontal: spacing.md,
  },
  handleWrap: {
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: radius.full,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  headerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  closeButton: {
    width: touchTarget.minIcon,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  treadHero: {
    width: "100%",
    aspectRatio: 4 / 3,
    maxHeight: 200,
    borderRadius: radius.md,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
  },
  sizeTag: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  priceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  askPricePad: {
    marginTop: 4,
  },
  fittingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: spacing.sm,
  },
  fittingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    flex: 1,
  },
  fittingTextWrap: {
    flex: 1,
    gap: 2,
  },
  specsBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  specsHeader: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  specsTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  specsBody: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  specValue: {
    fontWeight: "700",
    textAlign: "right",
    flexShrink: 1,
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  fullWidthBtn: {
    width: "100%",
  },
  footerStepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  stepper: {
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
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
  stepperQty: {
    minWidth: 32,
    textAlign: "center",
  },
  doneBtn: {
    flex: 1,
  },
});
