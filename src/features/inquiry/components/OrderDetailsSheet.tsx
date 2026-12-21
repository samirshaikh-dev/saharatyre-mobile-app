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
  PaymentMethod,
  VapiArea,
} from "@/types/tyre";

const MIN_ADDRESS_LENGTH = 10;

interface OrderDetailsSheetProps {
  visible: boolean;
  initialDetails: CustomerOrderDetails;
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

interface PaymentTileProps {
  label: string;
  icon: AppIconName;
  selected: boolean;
  onPress: () => void;
}

function PaymentTile({ label, icon, selected, onPress }: PaymentTileProps) {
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
      [colors.surface, colors.accentSoft]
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
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={styles.paymentTileWrap}
    >
      <Animated.View
        style={[
          styles.paymentTile,
          selected ? styles.tileFlat : styles.tileRaised,
          { shadowColor: colors.neumorphicShadow },
          tileAnimStyle,
        ]}
      >
        <View style={styles.paymentLeft}>
          <AppIcon
            name={icon}
            size={22}
            color={selected ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              typography.bodyMedium,
              styles.paymentLabel,
              { color: colors.text },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>

        <View
          style={[
            styles.radioCircle,
            {
              backgroundColor: selected ? colors.primary : "transparent",
              borderColor: selected ? colors.primary : colors.border,
            },
          ]}
        >
          {selected ? (
            <AppIcon name="check" size={14} color={colors.onPrimary} />
          ) : null}
        </View>
      </Animated.View>
    </PressableScale>
  );
}

export function OrderDetailsSheet({
  visible,
  initialDetails,
  summaryLabel,
  ctaLabel,
  onClose,
  onConfirm,
}: OrderDetailsSheetProps) {
  if (!visible) return null;
  return (
    <OrderDetailsSheetInner
      initialDetails={initialDetails}
      summaryLabel={summaryLabel}
      ctaLabel={ctaLabel}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function OrderDetailsSheetInner({
  initialDetails,
  summaryLabel,
  ctaLabel,
  onClose,
  onConfirm,
}: Omit<OrderDetailsSheetProps, "visible">) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();
  const motionEnabled = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const serviceAreas = shopConfig.serviceAreas;

  const [area, setArea] = useState<VapiArea | null>(initialDetails.area);
  const [address, setAddress] = useState(initialDetails.address);
  const [name, setName] = useState(initialDetails.name);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(
    initialDetails.paymentMethod
  );
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [addressFocused, setAddressFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);

  const trimmedAddress = address.trim();
  const addressError =
    attemptedSubmit && trimmedAddress.length < MIN_ADDRESS_LENGTH
      ? "Please add your full address (house/shop no. and landmark)."
      : null;
  const paymentError =
    attemptedSubmit && !paymentMethod
      ? "Please choose Cash or UPI."
      : null;

  const handleSubmit = () => {
    setAttemptedSubmit(true);
    if (trimmedAddress.length < MIN_ADDRESS_LENGTH || !paymentMethod) {
      return;
    }
    onConfirm({
      area,
      address: trimmedAddress,
      name: name.trim(),
      paymentMethod,
    });
  };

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
                backgroundColor: colors.surfaceScrim,
                borderTopColor: colors.border,
                paddingBottom: Math.max(insets.bottom, spacing.md),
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

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              {/* Area Chips */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.sectionLabel,
                    { color: colors.text },
                  ]}
                >
                  Where should we reach you?
                </Text>
                <View style={styles.chipsRow}>
                  {serviceAreas.map((option) => (
                    <AreaChip
                      key={option}
                      area={option}
                      selected={area === option}
                      onPress={() =>
                        setArea((prev) => (prev === option ? null : option))
                      }
                    />
                  ))}
                </View>
              </View>

              {/* Multiline Address Input */}
              <View style={styles.fieldGroup}>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  onFocus={() => setAddressFocused(true)}
                  onBlur={() => setAddressFocused(false)}
                  placeholder="House / shop no., building, road, landmark"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                  textAlignVertical="top"
                  accessibilityLabel="Full address"
                  style={[
                    styles.multilineInput,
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
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  e.g. 12, Shreeji Society, near Chala Circle
                </Text>
                {addressError ? (
                  <Text style={[typography.caption, { color: colors.danger }]}>
                    {addressError}
                  </Text>
                ) : null}
                {/* TODO: Add optional "Share my location" Google Maps link button once expo-location is installed. */}
              </View>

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

              {/* Payment Preference Radio Tiles */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    typography.bodyMedium,
                    styles.sectionLabel,
                    { color: colors.text },
                  ]}
                >
                  How will you pay?
                </Text>
                <View style={styles.paymentRow}>
                  <PaymentTile
                    label="Pay by Cash"
                    icon="cash"
                    selected={paymentMethod === "cash"}
                    onPress={() => setPaymentMethod("cash")}
                  />
                  <PaymentTile
                    label="Pay by UPI"
                    icon="qrcode-scan"
                    selected={paymentMethod === "upi"}
                    onPress={() => setPaymentMethod("upi")}
                  />
                </View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Preference only — pay directly at the shop or on delivery.
                </Text>
                {paymentError ? (
                  <Text style={[typography.caption, { color: colors.danger }]}>
                    {paymentError}
                  </Text>
                ) : null}
              </View>
            </ScrollView>

            {/* Primary WhatsApp CTA */}
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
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
    width: "100%",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    maxHeight: "90%",
    paddingHorizontal: spacing.md,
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
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  fieldGroup: {
    gap: spacing.xs + 4,
  },
  sectionLabel: {
    fontWeight: "700",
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
  multilineInput: {
    minHeight: 88,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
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
  paymentRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  paymentTileWrap: {
    flex: 1,
  },
  paymentTile: {
    minHeight: 58,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs + 2,
  },
  tileRaised: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.16,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  tileFlat: {
    ...Platform.select({
      ios: {
        shadowOpacity: 0,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  paymentLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  paymentLabel: {
    fontWeight: "700",
    fontSize: 14,
    flexShrink: 1,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
});
