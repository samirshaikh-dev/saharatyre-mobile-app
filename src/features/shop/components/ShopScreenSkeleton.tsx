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
      {/* Contact & Directions action buttons */}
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

      {/* Size-helper card skeleton */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.sizeHelperTop}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.sidewallBox}
          />
          <View style={styles.sizeHelperCopy}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.headingBar}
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
        </View>
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.outlinedBtnBar}
        />
      </View>

      {/* Shop info card skeleton (status badge + hours + address) */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.statusBadgePill}
        />

        <View style={styles.infoRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.iconBox} />
          <View style={styles.infoTextCol}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.labelBar}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.bodyLineFull}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.bodyLineMed}
            />
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.infoRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.iconBox} />
          <View style={styles.infoTextCol}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.labelBar}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.bodyLineFull}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.bodyLineMed}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.bodyLineShort}
            />
          </View>
        </View>
      </View>

      {/* Secondary utility buttons */}
      <View style={styles.utilityRow}>
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.utilityBtnBar}
        />
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.utilityBtnBar}
        />
      </View>
    </ScrollView>
  );
}

export const ShopScreenSkeleton = memo(ShopScreenSkeletonComponent);

const styles = StyleSheet.create({
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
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
  sizeHelperTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  sidewallBox: {
    width: 76,
    height: 76,
    borderRadius: radius.md - 4,
  },
  sizeHelperCopy: {
    flex: 1,
    gap: 6,
  },
  headingBar: {
    height: 18,
    width: "70%",
    borderRadius: 6,
  },
  outlinedBtnBar: {
    height: touchTarget.minIcon + 4,
    borderRadius: radius.md,
    width: "100%",
  },
  statusBadgePill: {
    height: 30,
    width: 170,
    borderRadius: radius.full,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
  },
  infoTextCol: {
    flex: 1,
    gap: 6,
  },
  labelBar: {
    height: 13,
    width: 96,
    borderRadius: 5,
  },
  bodyLineFull: {
    height: 15,
    width: "92%",
    borderRadius: 6,
  },
  bodyLineMed: {
    height: 15,
    width: "74%",
    borderRadius: 6,
  },
  bodyLineShort: {
    height: 15,
    width: "54%",
    borderRadius: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  utilityRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  utilityBtnBar: {
    flex: 1,
    height: touchTarget.minIcon,
    borderRadius: radius.md,
  },
});
