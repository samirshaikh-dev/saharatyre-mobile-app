import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps } from "react";

export type AppIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color: string;
}

export function AppIcon({ name, size = 20, color }: AppIconProps) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}
