import { Tabs } from "expo-router";

import { SaharaTabBar } from "@/components/navigation/SaharaTabBar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <SaharaTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Tyres" }} />
      <Tabs.Screen name="offers" options={{ title: "Offers" }} />
      <Tabs.Screen name="bag" options={{ title: "Bag" }} />
      <Tabs.Screen name="shop" options={{ title: "Shop" }} />
    </Tabs>
  );
}
