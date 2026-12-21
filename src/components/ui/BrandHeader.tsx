import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import logoSource from "@/assets/images/logo.png";
import { useTheme } from "@/hooks";
import { useShopConfig } from "@/store";
import { radius, screenPadding, spacing, typography } from "@/theme";

interface BrandHeaderProps {
  /** Optional content aligned to the right of the brand name (e.g. freshness indicator). */
  rightSlot?: ReactNode;
  /** Show the hairline bottom divider. Defaults to true. */
  showBottomBorder?: boolean;
}

export function BrandHeader({
  rightSlot,
  showBottomBorder = true,
}: BrandHeaderProps) {
  const { colors } = useTheme();
  const { shopConfig } = useShopConfig();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceScrim,
          borderBottomColor: showBottomBorder ? colors.border : "transparent",
          borderBottomWidth: showBottomBorder ? StyleSheet.hairlineWidth : 0,
        },
      ]}
    >
      <View style={styles.brandLeft}>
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
            accessibilityLabel={`${shopConfig.name} logo`}
          />
        </View>
        <Text
          style={[typography.title, styles.brandName, { color: colors.text }]}
          numberOfLines={1}
        >
          {shopConfig.name}
        </Text>
      </View>

      {rightSlot ? <View style={styles.rightWrap}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: screenPadding.compact,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    flexShrink: 1,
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
  brandName: {
    flexShrink: 1,
  },
  rightWrap: {
    flexShrink: 0,
  },
});
