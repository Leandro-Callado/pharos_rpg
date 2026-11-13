import { ThemedModal } from "@/components/ui/ThemedModal";
import {
  buttonStyle,
  gmButton,
  PALETTE_LABELS,
  PALETTES,
  RADIUS,
  SPACE,
  TYPE,
  type PaletteId,
} from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";

const PALETTE_SHORT: Record<PaletteId, string> = {
  classico: "Clássico",
  mesa: "Mesa",
  grimorio: "Grimório",
  vinho: "Vinho",
};

const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

interface HeaderThemeControlsProps {
  role?: "player" | "gm";
}

/**
 * Controles de tema no cabeçalho: seletor de paleta (Mesa / Grimório / Vinho)
 * ao lado do alternador claro/escuro.
 */
export function HeaderThemeControls({ role = "player" }: HeaderThemeControlsProps) {
  const { colors, isDark, palette, setPalette, toggleTheme } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const triggerStyle =
    role === "gm"
      ? gmButton(colors, "ghost")
      : buttonStyle(colors, "primary", "ghost");

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACE.sm,
        marginRight: 15,
      }}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Trocar paleta de tema (atual: ${PALETTE_LABELS[palette]})`}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: SPACE.sm,
            paddingVertical: 5,
            borderRadius: RADIUS.pill,
          },
          triggerStyle,
          webPointer,
        ]}
      >
        <Ionicons name="color-palette-outline" size={16} color={triggerStyle.color} />
        <Text
          style={{
            color: triggerStyle.color,
            fontSize: TYPE.label,
            fontWeight: "600",
          }}
        >
          {PALETTE_SHORT[palette]}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isDark ? "Mudar para tema claro" : "Mudar para tema escuro"}
        onPress={toggleTheme}
        activeOpacity={0.7}
        style={webPointer}
      >
        <Ionicons name={isDark ? "sunny" : "moon"} size={24} color={colors.text} />
      </TouchableOpacity>

      <ThemedModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Escolher Tema"
        animationType="fade"
      >
        <View style={{ padding: SPACE.lg, gap: SPACE.sm }}>
          {PALETTE_IDS.map((id) => {
            const isSelected = id === palette;
            const preview = PALETTES[id][isDark ? "dark" : "light"];
            const itemStyle = isSelected
              ? role === "gm"
                ? gmButton(colors, "solid")
                : buttonStyle(colors, "primary", "solid")
              : buttonStyle(colors, "primary", "disabled");

            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  setPalette(id);
                  setModalVisible(false);
                }}
                activeOpacity={0.8}
                style={[
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: SPACE.md,
                    paddingVertical: SPACE.md,
                    borderRadius: RADIUS.md,
                  },
                  itemStyle,
                  webPointer,
                ]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACE.sm }}>
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: RADIUS.pill,
                      backgroundColor: role === "gm" ? preview.gmFill : preview.primary,
                      borderWidth: 1,
                      borderColor: itemStyle.color,
                    }}
                  />
                  <Text
                    style={{
                      color: itemStyle.color,
                      fontSize: TYPE.body,
                      fontWeight: isSelected ? "700" : "500",
                    }}
                  >
                    {PALETTE_LABELS[id]}
                  </Text>
                </View>

                {isSelected && (
                  <Ionicons name="checkmark-circle" size={20} color={itemStyle.color} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ThemedModal>
    </View>
  );
}
