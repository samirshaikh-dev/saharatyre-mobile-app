import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components";
import { useTheme } from "@/hooks";
import { spacing, typography } from "@/theme";

export default function NotFoundRoute() {
  const { colors } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: "Not Found", headerShown: true }} />
      <Screen>
        <View style={styles.content}>
          <Text style={[typography.title, { color: colors.text }]}>
            Page not found
          </Text>
          <Link
            href="/(tabs)/index"
            replace
            style={[typography.body, styles.link, { color: colors.primary }]}
          >
            Go back home
          </Link>
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  link: {
    fontWeight: "600",
  },
});
