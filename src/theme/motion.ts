import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Shared motion tokens for the SaharaTyre customer app.
 * Never hardcode durations, springs, or stagger timings inside components.
 */
export const motion = {
  duration: {
    tap: 120,
    entrance: 220,
    exit: 180,
    segmented: 280,
    handoff: 150,
    shimmer: 950,
  },
  spring: {
    press: {
      damping: 22,
      stiffness: 340,
    },
    sheet: {
      damping: 26,
      stiffness: 260,
    },
  },
  scale: {
    press: 0.98,
    selectedTile: 1,
  },
  stagger: {
    step: 0,
    maxIndex: 0,
  },
} as const;

export type HapticKind = "light" | "success" | "none";

export function getStaggerDelay(index: number): number {
  const clamped = Math.max(0, Math.min(index, motion.stagger.maxIndex));
  return clamped * motion.stagger.step;
}

export const haptics = {
  light(): void {
    if (Platform.OS === "web") return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  success(): void {
    if (Platform.OS === "web") return;
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    ).catch(() => {});
  },
} as const;
