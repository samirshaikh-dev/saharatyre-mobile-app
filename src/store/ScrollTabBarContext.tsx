import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  Easing,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useMotionEnabled } from "@/hooks/useMotionEnabled";
import { motion } from "@/theme/motion";

interface ScrollTabBarContextValue {
  /** 0 = tab bar visible, 1 = tab bar hidden (slid down). */
  tabBarHidden: SharedValue<number>;
  /** Measured height of the bottom tab bar (px, includes bottom safe-area inset), updated on layout. */
  tabBarHeight: SharedValue<number>;
  /** React state mirror of measured tab bar height (px) for ScrollView/FlatList contentContainerStyle padding. */
  tabBarHeightPx: number;
  /** Updates both the UI-thread shared value and layout padding state when the tab bar measures. */
  setTabBarHeightPx: (height: number) => void;
  /** Reset tab bar to visible (e.g. when switching tabs). */
  showTabBar: () => void;
}

const ScrollTabBarContext = createContext<ScrollTabBarContextValue | null>(
  null
);

export function ScrollTabBarProvider({ children }: PropsWithChildren) {
  const tabBarHidden = useSharedValue(0);
  const tabBarHeight = useSharedValue(0);
  const [tabBarHeightPx, setTabBarHeightState] = useState(0);

  const setTabBarHeightPx = useCallback(
    (height: number) => {
      const rounded = Math.ceil(height);
      if (rounded > 0) {
        tabBarHeight.set(rounded);
        setTabBarHeightState((prev) => (prev === rounded ? prev : rounded));
      }
    },
    [tabBarHeight]
  );

  const showTabBar = useCallback(() => {
    tabBarHidden.set(
      withTiming(0, {
        duration: motion.duration.segmented,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [tabBarHidden]);

  const value = useMemo(
    () => ({
      tabBarHidden,
      tabBarHeight,
      tabBarHeightPx,
      setTabBarHeightPx,
      showTabBar,
    }),
    [tabBarHidden, tabBarHeight, tabBarHeightPx, setTabBarHeightPx, showTabBar]
  );

  return (
    <ScrollTabBarContext.Provider value={value}>
      {children}
    </ScrollTabBarContext.Provider>
  );
}

export function useOptionalScrollTabBar(): ScrollTabBarContextValue | null {
  return useContext(ScrollTabBarContext);
}

export function useScrollTabBar(): ScrollTabBarContextValue {
  const ctx = useContext(ScrollTabBarContext);
  if (!ctx) {
    throw new Error(
      "useScrollTabBar must be used within a ScrollTabBarProvider"
    );
  }
  return ctx;
}

/**
 * UI-thread scroll handler that hides the bottom tab bar on downward scroll
 * and reveals it on upward scroll, optionally forwarding `scrollY` to a caller
 * shared value (e.g. for header collapse) and threshold callback.
 */
export function useTabBarScrollHandler(options?: {
  scrollY?: SharedValue<number>;
  compactThreshold?: {
    showAt: number;
    hideAt: number;
    onChange: (visible: boolean) => void;
  };
}) {
  const { tabBarHidden } = useScrollTabBar();
  const motionEnabled = useMotionEnabled();
  const prevY = useSharedValue(0);
  const compactShown = useSharedValue(false);
  const scrollY = options?.scrollY;
  const showAt = options?.compactThreshold?.showAt ?? 96;
  const hideAt = options?.compactThreshold?.hideAt ?? 36;
  const onCompactChange = options?.compactThreshold?.onChange;

  return useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      if (scrollY) {
        scrollY.set(y);
      }

      if (motionEnabled) {
        const dy = y - prevY.get();
        if (y <= 16) {
          if (tabBarHidden.get() !== 0) {
            tabBarHidden.set(
              withTiming(0, {
                duration: motion.duration.segmented,
                easing: Easing.out(Easing.cubic),
              })
            );
          }
        } else if (dy > 10 && y > 48) {
          if (tabBarHidden.get() !== 1) {
            tabBarHidden.set(
              withTiming(1, {
                duration: motion.duration.segmented,
                easing: Easing.out(Easing.cubic),
              })
            );
          }
        } else if (dy < -10) {
          if (tabBarHidden.get() !== 0) {
            tabBarHidden.set(
              withTiming(0, {
                duration: motion.duration.segmented,
                easing: Easing.out(Easing.cubic),
              })
            );
          }
        }
      }
      prevY.set(y);

      if (onCompactChange) {
        if (!compactShown.get() && y > showAt) {
          compactShown.set(true);
          scheduleOnRN(onCompactChange, true);
        } else if (compactShown.get() && y < hideAt) {
          compactShown.set(false);
          scheduleOnRN(onCompactChange, false);
        }
      }
    },
  });
}
