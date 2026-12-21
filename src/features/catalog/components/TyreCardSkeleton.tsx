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
      <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.imageBox} />

      <View style={styles.rightCol}>
        <View style={styles.infoBlock}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.sizeBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.brandBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.fitsBar} />
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceCol}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.priceBar}
            />
            <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.tagBar} />
          </View>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.addPill} />
        </View>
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
    flexDirection: "row",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 10,
    gap: 10,
    alignItems: "center",
    minHeight: 148,
  },
  imageBox: {
    width: 108,
    height: 108,
    borderRadius: radius.md - 4,
    alignSelf: "flex-start",
  },
  rightCol: {
    flex: 1,
    justifyContent: "space-between",
    gap: 10,
  },
  infoBlock: {
    gap: 6,
  },
  sizeBar: {
    height: 20,
    width: "58%",
    borderRadius: 6,
  },
  brandBar: {
    height: 15,
    width: "76%",
    borderRadius: 6,
  },
  fitsBar: {
    height: 13,
    width: "64%",
    borderRadius: 6,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  priceCol: {
    gap: 5,
    flex: 1,
  },
  priceBar: {
    height: 24,
    width: 84,
    borderRadius: 6,
  },
  tagBar: {
    height: 14,
    width: 68,
    borderRadius: 5,
  },
  addPill: {
    width: 78,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
  },
});
