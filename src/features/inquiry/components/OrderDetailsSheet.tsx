import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  interpolateColor,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { useMotionEnabled, useTheme } from "@/hooks";
import { useShopConfig } from "@/store";
import {
  motion,
  radius,
  spacing,
  tabularNums,
  touchTarget,
  typography,
} from "@/theme";
import type {
  CustomerOrderDetails,
  FulfillmentMode,
  PaymentMethod,
  VapiArea,
} from "@/types/tyre";

const MIN_ADDRESS_LENGTH = 10;

interface OrderDetailsSheetProps {
  visible: boolean;
  initialDetails: CustomerOrderDetails;
  tyreCountLabel: string;
  qualifiesForFreeFitting: boolean;
  summaryLabel: string;
  ctaLabel: string;
  onClose: () => void;
  onConfirm: (details: CustomerOrderDetails) => void;
}

interface AreaChipProps {
  area: VapiArea;
  selected: boolean;
  onPress: () => void;
}

function AreaChip({ area, selected, onPress }: AreaChipProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const progress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    progress.set(
      motionEnabled
        ? withTiming(selected ? 1 : 0, { duration: motion.duration.tap })
        : selected
          ? 1
          : 0
    );
  }, [selected, motionEnabled, progress]);

  const animStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.surface, colors.primary]
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  return (
    <PressableScale
      onPress={onPress}
      haptic="light"
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Area ${area}`}
    >
      <Animated.View style={[styles.areaChip, animStyle]}>
        <Text
          style={[
            typography.caption,
            styles.areaChipLabel,
            { color: selected ? colors.onPrimary : colors.text },
          ]}
        >
          {area}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

interface ChoiceTileProps {
  label: string;
  icon: AppIconName;
  selected: boolean;
  onPress: () => void;
}

function ChoiceTile({ label, icon, selected, onPress }: ChoiceTileProps) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const progress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    progress.set(
      motionEnabled
        ? withTiming(selected ? 1 : 0, { duration: motion.duration.tap })
        : selected
          ? 1
          : 0
    );
  }, [selected, motionEnabled, progress]);

  const tileAnimStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.surface, colors.primary]
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
  }));

  return (
    <PressableScale
      onPress={onPress}
      haptic="light"
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={styles.choiceTileWrap}
    >
      <Animated.View style={[styles.choiceTile, tileAnimStyle]}>
        <View style={styles.choiceLeft}>
          <AppIcon
            name={icon}
            size={20}
            color={selected ? colors.onPrimary : colors.textMuted}
          />
          <Text
            style={[
              typography.bodyMedium,
              styles.choiceLabel,
              { color: selected ? colors.onPrimary : colors.text },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
        {selected ? (
          <AppIcon name="check" size={18} color={colors.onPrimary} />
        ) : null}
      </Animated.View>
    </PressableScale>
  );
}

export function OrderDetailsSheet({
  visible,
  initialDetails,
  tyreCountLabel,
  qualifiesForFreeFitting,
  summaryLabel,
  ctaLabel,
  onClose,
  onConfirm,
}: OrderDetailsSheetProps) {
  if (!visible) return null;
  return (
    <OrderDetailsSheetInner
      initialDetails={initialDetails}
      tyreCountLabel={tyreCountLabel}
      qualifiesForFreeFitting={qualifiesForFreeFitting}
      summaryLabel={summaryLabel}
      ctaLabel={ctaLabel}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function OrderDetailsSheetInner({
  initialDetails,
  tyreCountLabel,
  qualifiesForFreeFitting,
  summaryLabel,
  ctaLabel,
  onClose,
  onConfirm,
}: Omit<OrderDetailsSheetProps, "visible">) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const serviceAreas = shopConfig.serviceAreas;

  const [fulfillment, setFulfillment] = useState<FulfillmentMode>(
    initialDetails.fulfillment ?? "shop"
  );
  const [area, setArea] = useState<VapiArea | null>(initialDetails.area);
  const [address, setAddress] = useState(initialDetails.address);
  const [name, setName] = useState(initialDetails.name);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(
    initialDetails.paymentMethod
  );
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [addressFocused, setAddressFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);

  const isDeliver = fulfillment === "deliver";
  const showFreeFittingBadge = !isDeliver && qualifiesForFreeFitting;
  const trimmedAddress = address.trim();
  const addressError =
    attemptedSubmit && isDeliver && trimmedAddress.length < MIN_ADDRESS_LENGTH
      ? "Please enter your house/shop no. and landmark."
      : null;
  const paymentError =
    attemptedSubmit && !paymentMethod
      ? "Please choose Cash or UPI."
      : null;

  const handleSubmit = () => {
    setAttemptedSubmit(true);
    if (isDeliver && trimmedAddress.length < MIN_ADDRESS_LENGTH) {
      return;
    }
    if (!paymentMethod) {
      return;
    }
    onConfirm({
      fulfillment,
      area: isDeliver ? area : initialDetails.area,
      address: isDeliver ? trimmedAddress : initialDetails.address,
      name: name.trim(),
      paymentMethod,
    });
  };

  const sheetMaxHeight = Math.round(windowHeight * 0.92);

  return (
    <Modal
      visible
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
          accessibilityLabel="Close order details"
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardWrap}
        >
          <Animated.View
            entering={
              motionEnabled
                ? SlideInDown.duration(motion.duration.entrance)
                : FadeIn.duration(motion.duration.tap)
            }
            style={[
              styles.sheet,
              {
                maxHeight: sheetMaxHeight,
                backgroundColor: colors.surfaceScrim,
                borderTopColor: colors.border,
              },
            ]}
          >
            {/* Grab Handle */}
            <View style={styles.handleWrap}>
              <View
                style={[styles.handle, { backgroundColor: colors.border }]}
              />
            </View>

            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.headerTitleWrap}>
                <Text style={[typography.title, { color: colors.text }]}>
                  Almost done
                </Text>
                {showFreeFittingBadge ? (
                  <Text
                    style={[
                      typography.caption,
                      tabularNums,
                      styles.summaryText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {tyreCountLabel} ·{" "}
                    <Text style={{ color: colors.success, fontWeight: "700" }}>
                      Free fitting {"\u2713"}
                    </Text>
                  </Text>
                ) : (
                  <Text
                    style={[
                      typography.caption,
                      tabularNums,
                      styles.summaryText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {summaryLabel}
                  </Text>
                )}
              </View>
              <PressableScale
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.backgroundSubtle },
                ]}
              >
                <AppIcon name="close" size={22} color={colors.text} />
              </PressableScale>
            </View>

            {/* Scrollable Body (always scrolls cleanly above the docked CTA) */}
            <ScrollView
              style={styles.scrollView}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              {/* Fit at shop vs Deliver */}
              <View style={styles.choiceRow}>
                <ChoiceTile
                  label="Fit at shop"
                  icon="wrench-outline"
                  selected={fulfillment === "shop"}
                  onPress={() => setFulfillment("shop")}
                />
                <ChoiceTile
                  label="Deliver"
                  icon="moped"
                  selected={fulfillment === "deliver"}
                  onPress={() => setFulfillment("deliver")}
                />
              </View>

              {/* Delivery-only: Area chips + compact single address box */}
              {isDeliver ? (
                <>
                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        typography.bodyMedium,
                        styles.sectionLabel,
                        { color: colors.text },
                      ]}
                    >
                      Your area
                    </Text>
                    <View style={styles.chipsRow}>
                      {serviceAreas.map((option) => (
                        <AreaChip
                          key={option}
                          area={option}
                          selected={area === option}
                          onPress={() =>
                            setArea((prev) =>
                              prev === option ? null : option
                            )
                          }
                        />
                      ))}
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      onFocus={() => setAddressFocused(true)}
                      onBlur={() => setAddressFocused(false)}
                      placeholder="House no., landmark"
                      placeholderTextColor={colors.textMuted}
                      multiline
                      numberOfLines={2}
                      maxLength={500}
                      textAlignVertical="top"
                      accessibilityLabel="House number and landmark"
                      style={[
                        styles.addressInput,
                        {
                          backgroundColor: colors.surface,
                          borderColor: addressError
                            ? colors.danger
                            : addressFocused
                              ? colors.primary
                              : colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                    {addressError ? (
                      <Text
                        style={[typography.caption, { color: colors.danger }]}
                      >
                        {addressError}
                      </Text>
                    ) : null}
                  </View>
                </>
              ) : null}

              {/* Optional Name Input */}
              <View style={styles.fieldGroup}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setNameFocused(false)}
                  placeholder="Your name (optional)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                  maxLength={100}
                  returnKeyType="done"
                  accessibilityLabel="Your name (optional)"
                  style={[
                    styles.singleLineInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: nameFocused ? colors.primary : colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* Pay by: whole-tappable terracotta tiles */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.sectionLabel,
                    { color: colors.text },
                  ]}
                >
                  Pay by
                </Text>
                <View style={styles.choiceRow}>
                  <ChoiceTile
                    label="Cash"
                    icon="cash"
                    selected={paymentMethod === "cash"}
                    onPress={() => setPaymentMethod("cash")}
                  />
                  <ChoiceTile
                    label="UPI"
                    icon="qrcode-scan"
                    selected={paymentMethod === "upi"}
                    onPress={() => setPaymentMethod("upi")}
                  />
                </View>
                {paymentError ? (
                  <Text style={[typography.caption, { color: colors.danger }]}>
                    {paymentError}
                  </Text>
                ) : null}
              </View>
            </ScrollView>

            {/* Fixed Primary WhatsApp CTA Footer */}
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  paddingBottom: Math.max(insets.bottom, spacing.md),
                },
              ]}
            >
              <PrimaryButton
                variant="whatsapp"
                icon="whatsapp"
                label={ctaLabel}
                onPress={handleSubmit}
              />
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  keyboardWrap: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    flexShrink: 1,
    ...Platform.select({
      web: {
        backdropFilter: "blur(16px)",
      },
    }),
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
    marginBottom: spacing.sm + 4,
  },
  headerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  summaryText: {
    fontWeight: "700",
  },
  closeBtn: {
    width: touchTarget.minIcon,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  choiceRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  choiceTileWrap: {
    flex: 1,
  },
  choiceTile: {
    minHeight: touchTarget.minIcon + 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs + 2,
  },
  choiceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  choiceLabel: {
    fontWeight: "700",
    fontSize: 15,
    flexShrink: 1,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  areaChip: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  areaChipLabel: {
    fontWeight: "700",
    fontSize: 14,
  },
  addressInput: {
    minHeight: 60,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    lineHeight: 21,
  },
  singleLineInput: {
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    lineHeight: 20,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm + 4,
  },
});
