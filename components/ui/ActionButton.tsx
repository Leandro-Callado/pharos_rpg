import { ScalePressable } from "@/components/ui/ScalePressable";
import { buttonStyle, gmButton, type ChipSemantic } from "@/constants/design-tokens";
import { ThemeColors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text } from "react-native";

export interface ActionButtonProps {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  palette: ThemeColors;
  semantic?: ChipSemantic | "gm";
  solid?: boolean;
}

/**
 * Botão do kit de componentes. `solid` usa o fill semântico com o ink declarado
 * da paleta; sem `solid` é um chip neutro com o acento como ink e filete.
 * Estado desabilitado tem fill, filete e tinta declarados — nunca opacity, que
 * o contrato de design proíbe (docs/IDENTIDADE_VISUAL.md §9).
 */
export function ActionButton({
  label,
  icon,
  onPress,
  disabled,
  palette,
  semantic = "primary",
  solid = false,
}: ActionButtonProps) {
  const variant = disabled ? "disabled" : solid ? "solid" : "ghost";
  const style =
    semantic === "gm"
      ? gmButton(palette, variant)
      : buttonStyle(palette, semantic, variant);
  return (
    <ScalePressable
      haptic="light"
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 8,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={16} color={style.color} />}
      <Text style={{ color: style.color, fontWeight: "600", fontSize: 13 }}>{label}</Text>
    </ScalePressable>
  );
}
