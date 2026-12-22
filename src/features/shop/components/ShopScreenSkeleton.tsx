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
      {/* Hero brand block skeleton */}
      <View style={styles.heroSection}>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.heroLogo} />
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.heroTitle} />
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.heroDescLine1}
        />
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.heroDescLine2}
        />
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.statusBadgePill}
        />
      </View>

      {/* Three icon-first action tiles */}
      <View style={styles.actionTileRow}>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.actionTile} />
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.actionTile} />
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.actionTile} />
      </View>

      {/* Merged Visit us card skeleton */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.visitHeaderRow}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.visitTitleBar}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.visitPhoneBar}
          />
        </View>

        <View style={styles.infoRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.iconBox} />
          <View style={styles.infoTextCol}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.labelBar}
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
      </View>

      {/* Lighter size-helper card skeleton */}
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

      {/* Spread the word footer buttons */}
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
    paddingHorizontal: screenPadding.compact,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  heroSection: {
    alignItems: "center",
    gap: spacing.sm,
  },
  heroLogo: {
    width: 80,
    height: 80,
    borderRadius: 20,
  },
  heroTitle: {
    width: 170,
    height: 32,
    borderRadius: 8,
  },
  heroDescLine1: {
    width: "84%",
    height: 15,
    borderRadius: 6,
  },
  heroDescLine2: {
    width: "62%",
    height: 15,
    borderRadius: 6,
  },
  statusBadgePill: {
    height: 30,
    width: 176,
    borderRadius: radius.full,
    marginTop: spacing.xs,
  },
  actionTileRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
  },
  actionTile: {
    flex: 1,
    height: 74,
    borderRadius: radius.md,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  visitHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  visitTitleBar: {
    width: 72,
    height: 20,
    borderRadius: 6,
  },
  visitPhoneBar: {
    width: 112,
    height: 15,
    borderRadius: 6,
  },
  sizeHelperTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  sidewallBox: {
    width: 66,
    height: 66,
    borderRadius: radius.sm + 2,
  },
  sizeHelperCopy: {
    flex: 1,
    gap: 6,
  },
  headingBar: {
    height: 17,
    width: "68%",
    borderRadius: 6,
  },
  outlinedBtnBar: {
    height: touchTarget.minIcon,
    borderRadius: radius.md,
    width: "100%",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
  },
  iconBox: {
    width: 38,
    height: 38,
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
