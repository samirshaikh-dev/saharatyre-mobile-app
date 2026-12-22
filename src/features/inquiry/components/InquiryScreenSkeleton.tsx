import { memo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { SkeletonBlock, useSkeletonShimmer } from "@/components/ui/Skeleton";
import { useTheme } from "@/hooks";
import { radius, screenPadding, spacing, touchTarget } from "@/theme";

interface InquiryScreenSkeletonProps {
  bottomPadding: number;
}

function InquiryRowSkeleton({
  shimmerStyle,
}: {
  shimmerStyle: ReturnType<typeof useSkeletonShimmer>;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.row,
        {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.thumb} />

      <View style={styles.rowRight}>
        <View style={styles.titleCol}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.sizeBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.brandBar} />
        </View>

        <View style={styles.bottomRow}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.lineTotalBar}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.stepperPill}
          />
        </View>
      </View>
    </View>
  );
}

function InquiryScreenSkeletonComponent({
  bottomPadding,
}: InquiryScreenSkeletonProps) {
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
      accessibilityLabel="Loading your bag"
    >
      {/* Unified items card skeleton */}
      <View
        style={[
          styles.itemsCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <InquiryRowSkeleton shimmerStyle={shimmerStyle} />
        <View style={styles.addMoreLink}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.addMoreBar}
          />
        </View>
      </View>

      {/* 3-row total card skeleton */}
      <View
        style={[
          styles.totalCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.summaryRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.labelBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.valueBar} />
        </View>
        <View style={styles.summaryRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.labelBar} />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.valueBar} />
        </View>
        <View style={styles.summaryRow}>
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.labelBar} />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.totalValueBar}
          />
        </View>
      </View>
    </ScrollView>
  );
}

export const InquiryScreenSkeleton = memo(InquiryScreenSkeletonComponent);

const styles = StyleSheet.create({
  scrollContent: {
    padding: screenPadding.compact,
    gap: spacing.md,
  },
  itemsCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm + 4,
    alignItems: "center",
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: radius.sm + 2,
  },
  rowRight: {
    flex: 1,
    gap: spacing.xs + 4,
  },
  titleCol: {
    gap: 6,
  },
  sizeBar: {
    height: 19,
    width: "55%",
    borderRadius: 6,
  },
  brandBar: {
    height: 14,
    width: "78%",
    borderRadius: 6,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lineTotalBar: {
    height: 20,
    width: 68,
    borderRadius: 6,
  },
  stepperPill: {
    width: 96,
    height: 40,
    borderRadius: radius.full,
  },
  addMoreLink: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  addMoreBar: {
    height: 16,
    width: 128,
    borderRadius: 6,
  },
  totalCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm + 2,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  labelBar: {
    height: 15,
    width: 72,
    borderRadius: 6,
  },
  valueBar: {
    height: 15,
    width: 64,
    borderRadius: 6,
  },
  totalValueBar: {
    height: 22,
    width: 80,
    borderRadius: 6,
  },
});
