import { useTheme } from "@/context/ThemeContext";
import { buttonStyle, type ChipSemantic, type Palette } from "@/constants/design-tokens";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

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

  // Cada tipo de ação é uma semântica da paleta; "gasto" é o estado desabilitado
  // do kit (fill e filete neutros), nunca opacity. Ex-#fb8c00 e #8e24aa eram hex
  // Material sem ink declarado.
  const actionsConfig: {
    type: ActionType;
    label: string;
    icon: any;
    semantic: ChipSemantic;
  }[] = [
    {
      type: "standard",
      label: "Padrão",
      icon: "sword-cross",
      semantic: "primary",
    },
    {
      type: "bonus",
      label: "Bônus",
      icon: "star-four-points",
      semantic: "warning",
    },
    {
      type: "reaction",
      label: "Reação",
      icon: "shield-alert",
      semantic: "secondary",
    },
  ];

  return (
    <View style={styles.actionsRow}>
      {actionsConfig.map(({ type, label, icon, semantic }) => {
        const isActive = turnActions[type];
        const button = buttonStyle(colors, semantic, isActive ? "solid" : "disabled");

        return (
          <TouchableOpacity
            key={type}
            style={[styles.actionBtn, button]}
            onPress={() => onToggle(type)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: isActive ? colors.surface : colors.inputBg }]}>
              <MaterialCommunityIcons
                name={icon}
                size={16}
                color={button.color}
              />
            </View>
            <Text
              style={[styles.actionBtnText, { color: button.color }]}
            >
              {label}
            </Text>
            {!isActive && (
              <View style={styles.spentOverlay}>
                <MaterialCommunityIcons name="close" size={12} color={colors.textSecondary} />
              </View>
            )}
          </TouchableOpacity>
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
