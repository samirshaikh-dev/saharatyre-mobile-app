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
        styles.rowCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.thumb} />

      <View style={styles.rowRight}>
        <View style={styles.rowTop}>
          <View style={styles.titleCol}>
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.sizeBar}
            />
            <SkeletonBlock
              shimmerStyle={shimmerStyle}
              style={styles.brandBar}
            />
          </View>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.stepperPill}
          />
        </View>

        <View style={styles.priceRow}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.unitPriceBar}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.lineTotalBar}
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
      <View style={styles.section}>
        <InquiryRowSkeleton shimmerStyle={shimmerStyle} />
        <InquiryRowSkeleton shimmerStyle={shimmerStyle} />
      </View>

      {/* Free fitting switch card skeleton */}
      <View
        style={[
          styles.fittingCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.iconCircle} />
        <View style={styles.fittingCopy}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.fittingTitleBar}
          />
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.fittingSubBar}
          />
        </View>
        <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.switchPill} />
      </View>

      {/* Total card skeleton */}
      <View
        style={[
          styles.totalCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.totalRow}>
          <SkeletonBlock
            shimmerStyle={shimmerStyle}
            style={styles.totalLabelBar}
          />
          <SkeletonBlock shimmerStyle={shimmerStyle} style={styles.savePill} />
        </View>
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.totalAmountBar}
        />
        <SkeletonBlock
          shimmerStyle={shimmerStyle}
          style={styles.progressBar}
        />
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
  section: {
    gap: spacing.sm + 2,
  },
  rowCard: {
    flexDirection: "row",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm + 4,
    gap: spacing.sm + 4,
    alignItems: "center",
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.sm + 2,
  },
  rowRight: {
    flex: 1,
    gap: spacing.sm,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  titleCol: {
    flex: 1,
    gap: 6,
  },
  sizeBar: {
    height: 20,
    width: "65%",
    borderRadius: 6,
  },
  brandBar: {
    height: 15,
    width: "82%",
    borderRadius: 6,
  },
  stepperPill: {
    width: 96,
    height: touchTarget.minIcon,
    borderRadius: radius.full,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  unitPriceBar: {
    height: 14,
    width: 74,
    borderRadius: 5,
  },
  lineTotalBar: {
    height: 20,
    width: 68,
    borderRadius: 6,
  },
  fittingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
  },
  fittingCopy: {
    flex: 1,
    gap: 6,
  },
  fittingTitleBar: {
    height: 16,
    width: "62%",
    borderRadius: 6,
  },
  fittingSubBar: {
    height: 13,
    width: "46%",
    borderRadius: 5,
  },
  switchPill: {
    width: 48,
    height: 28,
    borderRadius: radius.full,
  },
  totalCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabelBar: {
    height: 16,
    width: 48,
    borderRadius: 6,
  },
  savePill: {
    height: 24,
    width: 82,
    borderRadius: radius.full,
  },
  totalAmountBar: {
    height: 32,
    width: 128,
    borderRadius: 8,
  },
  progressBar: {
    height: 7,
    width: "100%",
    borderRadius: radius.full,
    marginTop: spacing.xs,
  },
});
