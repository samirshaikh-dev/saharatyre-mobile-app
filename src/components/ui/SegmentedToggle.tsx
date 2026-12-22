import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTheme } from "@/hooks";
import {
  haptics,
  radius,
  spacing,
  tabularNums,
  touchTarget,
} from "@/theme";

export interface SegmentedToggleOption<T extends string = string> {
  value: T;
  label: string;
  icon: AppIconName;
  count?: number;
  accessibilityLabel?: string;
}

export interface SegmentedToggleProps<T extends string = string> {
  options: readonly SegmentedToggleOption<T>[];
  value: T;
  onChange: (nextValue: T) => void;
}

/**
 * Reusable option switcher for 2-4 options rendered as equal-width tappable tiles
 * (only the selected tile is filled; unselected tiles keep full-contrast dark text).
 * Automatically falls back to a horizontally scrolling chip row when given 5+ options.
 */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: SegmentedToggleProps<T>) {
  const { colors } = useTheme();

  const handleSelect = (nextValue: T) => {
    if (nextValue === value) return;
    haptics.light();
    onChange(nextValue);
  };

  // Fallback for 5+ options: horizontally scrolling chip row
  if (options.length > 4) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollChipRow}
        accessibilityRole="tablist"
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          const a11yLabel =
            option.accessibilityLabel ??
            (typeof option.count === "number"
              ? `${option.label}, ${option.count} tyres`
              : option.label);

          return (
            <Pressable
              key={option.value}
              onPress={() => handleSelect(option.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={a11yLabel}
              style={[
                styles.scrollChip,
                {
                  backgroundColor: isSelected
                    ? colors.primaryPressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.primaryPressed
                    : colors.border,
                },
              ]}
            >
              <AppIcon
                name={option.icon}
                size={20}
                color={isSelected ? colors.onPrimary : colors.text}
              />
              <Text
                style={[
                  styles.scrollChipLabel,
                  {
                    color: isSelected ? colors.onPrimary : colors.text,
                    fontWeight: isSelected ? "700" : "600",
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                {option.label}
              </Text>
              {typeof option.count === "number" && option.count > 0 ? (
                <Text
                  style={[
                    styles.countText,
                    tabularNums,
                    {
                      color: isSelected ? colors.onPrimary : colors.textMuted,
                    },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {option.count}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View accessibilityRole="tablist" style={styles.tilesRow}>
      {options.map((option) => {
        const isSelected = option.value === value;
        const showCount =
          typeof option.count === "number" && option.count > 0;
        const a11yLabel =
          option.accessibilityLabel ??
          (typeof option.count === "number"
            ? `${option.label}, ${option.count} tyres`
            : option.label);

        return (
          <PressableScale
            key={option.value}
            onPress={() => handleSelect(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={a11yLabel}
            style={[
              styles.tile,
              {
                backgroundColor: isSelected
                  ? colors.primaryPressed
                  : colors.surface,
                borderColor: isSelected
                  ? colors.primaryPressed
                  : colors.border,
              },
            ]}
          >
            <AppIcon
              name={option.icon}
              size={20}
              color={isSelected ? colors.onPrimary : colors.text}
            />

            <Text
              style={[
                styles.label,
                {
                  color: isSelected ? colors.onPrimary : colors.text,
                  fontWeight: isSelected ? "700" : "600",
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              maxFontSizeMultiplier={1.2}
            >
              {option.label}
            </Text>

            {showCount ? (
              <Text
                style={[
                  styles.countText,
                  tabularNums,
                  {
                    color: isSelected ? colors.onPrimary : colors.textMuted,
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                {option.count}
              </Text>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tilesRow: {
    flexDirection: "row",
    gap: spacing.sm + 2,
    width: "100%",
  },
  tile: {
    flex: 1,
    minHeight: touchTarget.minIcon,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    flexShrink: 1,
    fontSize: 15.5,
    lineHeight: 20,
  },
  countText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
  },
  scrollChipRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: 2,
  },
  scrollChip: {
    minHeight: touchTarget.minIcon,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  scrollChipLabel: {
    fontSize: 15,
    lineHeight: 19,
  },
});
