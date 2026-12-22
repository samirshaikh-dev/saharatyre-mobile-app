import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import { useTheme } from "@/hooks";
import { radius, spacing, touchTarget } from "@/theme";

interface TyreCardSkeletonProps {
  count?: number;
}

function TyreCardSkeletonItem({
  shimmerStyle,
}: {
  shimmerStyle: ReturnType<typeof useSkeletonShimmer>;
}) {
  const { colors } = useTheme();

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
      <View style={styles.topSection}>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.imageBox} />

        <View style={styles.infoBlock}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.sizeBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.brandBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.fitsBar} />
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.bottomSection}>
        <View style={styles.priceCol}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.priceBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.tagBar} />
        </View>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.addPill} />
      </View>
    </View>
  );
}

function TyreCardSkeletonListComponent({ count = 5 }: TyreCardSkeletonProps) {
  const shimmerStyle = useSkeletonShimmer();

  return (
    <View
      style={styles.list}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading tyres"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <TyreCardSkeletonItem key={idx} shimmerStyle={shimmerStyle} />
      ))}
    </View>
  );
}

export const TyreCardSkeletonList = memo(TyreCardSkeletonListComponent);

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm + 2,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  topSection: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  imageBox: {
    width: 120,
    height: 120,
    borderRadius: radius.md - 4,
  },
  infoBlock: {
    flex: 1,
    gap: 8,
  },
  sizeBar: {
    height: 22,
    width: "56%",
    borderRadius: 6,
  },
  brandBar: {
    height: 16,
    width: "78%",
    borderRadius: 6,
  },
  fitsBar: {
    height: 14,
    width: "64%",
    borderRadius: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 12,
  },
  bottomSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  priceCol: {
    gap: 5,
    flex: 1,
  },
  priceBar: {
    height: 22,
    width: 96,
    borderRadius: 6,
  },
  tagBar: {
    height: 15,
    width: 72,
    borderRadius: 5,
  },
  addPill: {
    width: 116,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
  },
});
