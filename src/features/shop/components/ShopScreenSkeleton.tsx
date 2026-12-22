import { memo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import { useTheme } from "@/hooks";
import { radius, screenPadding, spacing, touchTarget } from "@/theme";

interface ShopScreenSkeletonProps {
  bottomPadding: number;
}

function ShopScreenSkeletonComponent({
  bottomPadding,
}: ShopScreenSkeletonProps) {
  const { colors } = useTheme();
  const shimmerStyle = useSkeletonShimmer();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: bottomPadding },
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading shop details"
    >
      {/* Compact horizontal header skeleton */}
      <View style={styles.headerRow}>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.headerLogo} />
        <View style={styles.headerTextCol}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.headerTitle}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.headerTagline}
          />
        </View>
      </View>

      {/* Shop front photo banner skeleton */}
      <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.photoCard} />

      {/* Full-width WhatsApp CTA + Call / Directions row */}
      <View style={styles.actionsSection}>
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.primaryCtaBar}
        />
        <View style={styles.secondaryActionRow}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.secondaryCtaBar}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.secondaryCtaBar}
          />
        </View>
      </View>

      {/* Address + collapsible hours card skeleton */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.addressLines}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.bodyLineMed}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.bodyLineFull}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.bodyLineShort}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.hoursLine} />
      </View>

      {/* Footer bar skeleton */}
      <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.footerBar} />
    </ScrollView>
  );
}

export const ShopScreenSkeleton = memo(ShopScreenSkeletonComponent);

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  headerLogo: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  headerTextCol: {
    flex: 1,
    gap: 6,
  },
  headerTitle: {
    width: 150,
    height: 24,
    borderRadius: 6,
  },
  headerTagline: {
    width: 120,
    height: 15,
    borderRadius: 5,
  },
  photoCard: {
    height: 152,
    borderRadius: radius.md,
    width: "100%",
  },
  actionsSection: {
    gap: spacing.sm + 2,
  },
  primaryCtaBar: {
    height: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
    width: "100%",
  },
  secondaryActionRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  secondaryCtaBar: {
    flex: 1,
    height: touchTarget.primaryCtaHeight,
    borderRadius: radius.md,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  addressLines: {
    gap: 8,
  },
  bodyLineFull: {
    height: 15,
    width: "90%",
    borderRadius: 6,
  },
  bodyLineMed: {
    height: 16,
    width: "76%",
    borderRadius: 6,
  },
  bodyLineShort: {
    height: 15,
    width: "60%",
    borderRadius: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  hoursLine: {
    height: 18,
    width: "70%",
    borderRadius: 6,
  },
  footerBar: {
    height: touchTarget.minIcon + 2,
    borderRadius: radius.md,
    width: "100%",
  },
});
