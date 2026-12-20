import type { ErrorBoundaryProps } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Screen } from "@/components/ui/Screen";
import { INQUIRY_DISPLAY_PHONE } from "@/constants/shop";
import { useTheme } from "@/hooks";
import { spacing, typography } from "@/theme";

export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();

  return (
    <Screen>
      <View style={styles.container}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: colors.accentSoft },
          ]}
        >
          <AppIcon name="alert-circle-outline" size={40} color={colors.danger} />
        </View>

        <Text style={[typography.title, styles.title, { color: colors.text }]}>
          Something went wrong
        </Text>

        <Text
          style={[
            typography.body,
            styles.message,
            { color: colors.textMuted },
          ]}
        >
          {error.message || "Unexpected error while loading SaharaTyre."}
        </Text>

        <PrimaryButton
          label="Try Again"
          icon="refresh"
          onPress={retry}
          style={styles.button}
        />

        <Text
          style={[
            typography.caption,
            styles.supportText,
            { color: colors.textMuted },
          ]}
        >
          Need tyres urgently in Vapi? Call/WhatsApp {INQUIRY_DISPLAY_PHONE}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
  },
  message: {
    textAlign: "center",
    maxWidth: 320,
  },
  button: {
    minWidth: 200,
    marginTop: spacing.xs,
  },
  supportText: {
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
