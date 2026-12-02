import { useAlert } from "@/context/AlertContext";
import { useTheme } from "@/context/ThemeContext";
import { chipFor, RADIUS, SPACE } from "@/constants/design-tokens";
import type { Combatant } from "@/types/rpg";
import { LOAD_CATEGORY_INFO } from "@/utils/encumbranceRules";
import {
  clampExhaustion,
  EXHAUSTION_LEVEL_EFFECTS,
  type ExhaustionLevel,
} from "@/utils/exhaustionRules";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface BurdenBadgesProps {
  combatant: Pick<Combatant, "exhaustionLevel" | "encumbrance" | "speed">;
}

/** Exaustão e carga do combatente, com os efeitos ao tocar. */
export const BurdenBadges = ({ combatant }: BurdenBadgesProps) => {
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const level = clampExhaustion(combatant.exhaustionLevel);
  const load = combatant.encumbrance ?? "light";
  if (level === 0 && load === "light") return null;

  const exhaustionChip = chipFor(colors, level >= 6 ? "error" : "warning");
  const loadChip = chipFor(colors, load === "overloaded" ? "error" : "warning");

  const showExhaustion = () =>
    showAlert(
      level >= 6 ? "Desmaiado (Exaustão 6)" : `Exaustão ${level}`,
      ([1, 2, 3, 4, 5, 6] as const)
        .filter((n) => n <= level)
        .map((n) => `${n}. ${EXHAUSTION_LEVEL_EFFECTS[n as Exclude<ExhaustionLevel, 0>]}`)
        .join("\n") + (combatant.speed ? `\n\nDeslocamento: ${combatant.speed}` : ""),
    );

  return (
    <View style={styles.row}>
      {level > 0 && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Exaustão nível ${level}. Toque para ver os efeitos.`}
          style={[styles.chip, exhaustionChip]}
          onPress={showExhaustion}
        >
          <MaterialCommunityIcons name="sleep" size={12} color={exhaustionChip.color} />
          <Text style={[styles.text, { color: exhaustionChip.color }]}>
            {level >= 6 ? "Desmaiado" : `Exaustão ${level}`}
          </Text>
        </TouchableOpacity>
      )}
      {load !== "light" && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${LOAD_CATEGORY_INFO[load].label}. Toque para ver os efeitos.`}
          style={[styles.chip, loadChip]}
          onPress={() => showAlert(LOAD_CATEGORY_INFO[load].label, LOAD_CATEGORY_INFO[load].effects)}
        >
          <MaterialCommunityIcons name="weight" size={12} color={loadChip.color} />
          <Text style={[styles.text, { color: loadChip.color }]}>{LOAD_CATEGORY_INFO[load].label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.xs },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  text: { fontSize: 11, fontWeight: "bold" },
});
