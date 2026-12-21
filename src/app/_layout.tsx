import { NavigationBar } from "expo-navigation-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useRef } from "react";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppErrorBoundary } from "@/components/ui/AppErrorBoundary";
import {
  InquiryProvider,
  ShopConfigProvider,
  useInquiry,
} from "@/store";
import { colors } from "@/theme";

export { AppErrorBoundary as ErrorBoundary };

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

if (Platform.OS !== "web") {
  void SplashScreen.preventAutoHideAsync().catch(() => {});
  SplashScreen.setOptions({
    duration: 300,
    fade: true,
  });
}

function RootNavigator() {
  const { hydrated } = useInquiry();
  const splashHiddenRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === "web" || splashHiddenRef.current) return;

    const hideOnce = () => {
      if (splashHiddenRef.current) return;
      splashHiddenRef.current = true;
      SplashScreen.hide();
    };

    if (hydrated) {
      hideOnce();
      return;
    }

    const fallbackTimer = setTimeout(hideOnce, 1200);
    return () => clearTimeout(fallbackTimer);
  }, [hydrated]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_bottom",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.light.background).catch(
      () => {}
    );
    if (Platform.OS === "android") {
      NavigationBar.setStyle("dark");
    }
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ShopConfigProvider>
          <InquiryProvider>
            <StatusBar style="dark" />
            <NavigationBar style="dark" />
            <RootNavigator />
          </InquiryProvider>
        </ShopConfigProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
});
