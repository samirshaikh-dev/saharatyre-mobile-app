import { StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components";
import { useTheme } from "@/hooks";
import { spacing, typography } from "@/theme";

export function HomeScreen() {
  const { colors } = useTheme();

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={[typography.title, { color: colors.text }]}>
          Sahara Tyre
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
});
