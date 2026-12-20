import { useReducedMotion } from "react-native-reanimated";

/**
 * Returns true when full motion (springs, slides, staggers) should run.
 * When false (OS Reduce Motion is enabled), components should skip springs,
 * staggers, and slides in favor of short opacity fades or no animation.
 */
export function useMotionEnabled(): boolean {
  return !useReducedMotion();
}
