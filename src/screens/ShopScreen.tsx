import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import logoSource from "@/assets/images/logo.png";
import { AppIcon } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { SHOP_CONFIG } from "@/constants/shop";
import { useTheme } from "@/hooks";
import { radius, screenPadding, spacing, touchTarget, typography } from "@/theme";

type LanguageCode = "en" | "hi" | "gu";

// TODO(i18n): Connect these options to a real i18n provider (e.g. i18next / expo-localization)
// once Hindi and Gujarati string dictionaries are added to the app.
const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "gu", label: "ગુજરાતી" },
];

export function ShopScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [selectedLang, setSelectedLang] = useState<LanguageCode>("en");
  const [actionError, setActionError] = useState<string | null>(null);

  const openExternal = async (url: string, fallbackMessage: string) => {
    setActionError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setActionError(fallbackMessage);
    }
  };

  const handleCall = () => {
    void openExternal(
      `tel:${SHOP_CONFIG.phoneDigits}`,
      `Could not start a phone call. Dial ${SHOP_CONFIG.displayPhone}.`
    );
  };

  const handleWhatsApp = () => {
    const greeting = encodeURIComponent(
      `Hi ${SHOP_CONFIG.name} Vapi, I have a question about 2-wheeler tyres.`
    );
    void openExternal(
      `https://wa.me/${SHOP_CONFIG.whatsappDigits}?text=${greeting}`,
      `Could not open WhatsApp. Message ${SHOP_CONFIG.displayPhone}.`
    );
  };

  const handleDirections = () => {
    void openExternal(
      SHOP_CONFIG.mapUrl,
      `Could not open Maps. Search "${SHOP_CONFIG.name}, ${SHOP_CONFIG.city}".`
    );
  };

  const handleSelectLanguage = (code: LanguageCode) => {
    setSelectedLang(code);
  };

  return (
    <Screen edges={["top"]}>
      {/* Sticky Frosted Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surfaceScrim,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <View
            style={[
              styles.logoBox,
              {
                backgroundColor: colors.logoBackdrop,
                borderColor: colors.border,
              },
            ]}
          >
            <Image
              source={logoSource}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel="SaharaTyre logo"
            />
          </View>
          <View style={styles.brandTextWrap}>
            <Text style={[typography.title, { color: colors.text }]}>
              {SHOP_CONFIG.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {SHOP_CONFIG.city}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: spacing.xl + 76 + insets.bottom },
        ]}
      >
        {/* One-Tap Contact & Directions Actions */}
        <View style={styles.actionsSection}>
          <PrimaryButton
            label="WhatsApp Shop"
            variant="whatsapp"
            icon="whatsapp"
            onPress={handleWhatsApp}
          />

          <View style={styles.secondaryActionRow}>
            <View style={styles.halfBtn}>
              <PrimaryButton
                label="Call"
                variant="primary"
                icon="phone"
                onPress={handleCall}
              />
            </View>

            <PressableScale
              onPress={handleDirections}
              accessibilityRole="button"
              accessibilityLabel="Open directions in Maps"
              style={[
                styles.directionsBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  shadowColor: colors.neumorphicShadow,
                },
              ]}
            >
              <AppIcon
                name="directions"
                size={22}
                color={colors.primaryText}
              />
              <Text
                style={[
                  typography.bodyMedium,
                  styles.directionsLabel,
                  { color: colors.text },
                ]}
              >
                Directions
              </Text>
            </PressableScale>
          </View>
        </View>

        {actionError ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.danger,
              },
            ]}
          >
            <AppIcon
              name="alert-circle-outline"
              size={20}
              color={colors.danger}
            />
            <Text
              style={[
                typography.caption,
                styles.errorText,
                { color: colors.danger },
              ]}
            >
              {actionError}
            </Text>
          </View>
        ) : null}

        {/* Shop Info Card: Hours, Address, Phone */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.infoRow}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="clock-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Opening Hours
              </Text>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {SHOP_CONFIG.hours}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="map-marker-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Shop Address
              </Text>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {SHOP_CONFIG.address}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoRow}>
            <View
              style={[
                styles.infoIconBox,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <AppIcon
                name="phone-outline"
                size={22}
                color={colors.primaryText}
              />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Phone / WhatsApp
              </Text>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {SHOP_CONFIG.displayPhone}
              </Text>
            </View>
          </View>
        </View>

        {/* Language Switch (TODO stub until i18n is added) */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.langHeader}>
            <AppIcon name="translate" size={20} color={colors.primaryText} />
            <Text style={[typography.bodyMedium, { color: colors.text }]}>
              Language
            </Text>
          </View>

          <View style={styles.langRow}>
            {LANGUAGE_OPTIONS.map((option) => {
              const isSelected = selectedLang === option.code;
              return (
                <PressableScale
                  key={option.code}
                  onPress={() => handleSelectLanguage(option.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.langChip,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.backgroundSubtle,
                      borderColor: isSelected
                        ? colors.primaryPressed
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.langLabel,
                      {
                        color: isSelected ? colors.onPrimary : colors.text,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          {selectedLang !== "en" ? (
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Hindi and Gujarati translations are coming soon.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: screenPadding.compact,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md - 4,
    borderWidth: 1,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  brandTextWrap: {
    flex: 1,
  },
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  actionsSection: {
    gap: spacing.sm + 2,
  },
  secondaryActionRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  halfBtn: {
    flex: 1,
  },
  directionsBtn: {
    flex: 1,
    minHeight: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  directionsLabel: {
    fontWeight: "700",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontWeight: "600",
  },
  infoCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextCol: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  langHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  langRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  langChip: {
    flex: 1,
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  langLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
});
