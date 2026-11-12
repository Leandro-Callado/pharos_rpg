import { ScalePressable } from "@/components/ui/ScalePressable";
import { useTheme } from "@/context/ThemeContext";
import { actionStyle, type ActionKind, type Palette } from "@/constants/design-tokens";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

// Definição dos tipos de ação
export type ActionType = "standard" | "bonus" | "reaction";

interface ActionTrackerProps {
  turnActions: {
    standard: boolean;
    bonus: boolean;
    reaction: boolean;
  };
  onToggle: (type: ActionType) => void;
}

export const ActionTracker = ({
  turnActions,
  onToggle,
}: ActionTrackerProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  // Cada tipo de ação tem token próprio na paleta (actionStyle). "Gasto" é o
  // estado neutro do kit, nunca opacity. Ex-#fb8c00 e #8e24aa eram hex Material
  // sem ink declarado. O ink do ícone vem do tile: sentar sobre `surface` um ink
  // declarado para o fill saturado dava 1,29:1 em E escuro.
  const actionsConfig: { type: ActionKind; label: string; icon: any }[] = [
    { type: "standard", label: "Padrão", icon: "sword-cross" },
    { type: "bonus", label: "Bônus", icon: "star-four-points" },
    { type: "reaction", label: "Reação", icon: "shield-alert" },
  ];

  return (
    <View style={styles.actionsRow}>
      {actionsConfig.map(({ type, label, icon }) => {
        const isActive = turnActions[type];
        const tile = actionStyle(colors, type, isActive);

        return (
          <ScalePressable
            key={type}
            haptic="selection"
            style={[styles.actionBtn, tile]}
            onPress={() => onToggle(type)}
          >
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons name={icon} size={16} color={tile.color} />
            </View>
            <Text style={[styles.actionBtnText, { color: tile.color }]}>
              {label}
            </Text>
            {!isActive && (
              <View style={styles.spentOverlay}>
                <MaterialCommunityIcons name="close" size={12} color={colors.text} />
              </View>
            )}
          </ScalePressable>
        );
      })}
    </View>
  );
};

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    actionsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 10,
      marginBottom: 16,
    },
    actionBtn: {
      flex: 1,
      height: 72,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      borderWidth: 1,
      elevation: 3,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      position: "relative",
    },
    iconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    actionBtnText: {
      fontWeight: "900",
      fontSize: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    spentOverlay: {
      position: "absolute",
      top: 4,
      right: 4,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    }
  });
