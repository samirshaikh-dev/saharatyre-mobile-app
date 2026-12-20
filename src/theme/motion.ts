import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Shared motion tokens for the SaharaTyre customer app.
 * Never hardcode durations, springs, or stagger timings inside components.
 */
export const motion = {
  duration: {
    tap: 150,
    entrance: 300,
    exit: 200,
    handoff: 400,
    shimmer: 900,
    pulse: 750,
  },
  spring: {
    press: {
      damping: 15,
      stiffness: 300,
    },
    sheet: {
      damping: 18,
      stiffness: 220,
    },
  },
  scale: {
    press: 0.96,
    selectedTile: 0.985,
  },
  stagger: {
    step: 40,
    maxIndex: 8,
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
