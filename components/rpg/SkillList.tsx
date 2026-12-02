import { ScalePressable } from "@/components/ui/ScalePressable";
import { useTheme } from "@/context/ThemeContext";
import { buttonStyle, chipFor } from "@/constants/design-tokens";
import { loadMetrics, skillCheckPenalty } from "@/utils/encumbranceRules";
import { SKILL_GROUPS } from "@/data/expertiseData";
import { AttributeName, Character, ProficiencyLevel } from "@/types/rpg";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface SkillListProps {
  character: Character;
  // Agora passamos o novo nível para o pai salvar
  onUpdateSkillLevel: (skillName: string, newLevel: ProficiencyLevel) => void;
  onShowDescription: (skillName: string) => void;
}

// Componente Interno de Badge para os níveis NT, T, E, EX
const ProficiencyBadge = ({
  level,
  onPress,
}: {
  level: ProficiencyLevel;
  onPress: () => void;
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  // NT usa preenchimento neutro (não treinado); T, E e EX usam fill sólido
  // semântico com ink AA declarado da paleta para se destacar da lista.
  const config = {
    0: { label: "NT", ...buttonStyle(colors, "primary", "disabled") },
    1: { label: "T", ...buttonStyle(colors, "success", "solid") }, // Treinado (+2)
    2: { label: "E", ...buttonStyle(colors, "info", "solid") }, // Especialista (+4)
    3: { label: "EX", ...buttonStyle(colors, "primary", "solid") }, // Expert (+6)
  };

  const current = config[level];

  return (
    <ScalePressable
      haptic="selection"
      onPress={onPress}
      style={[styles.badgeContainer, current]}
    >
      <Text style={[styles.badgeText, { color: current.color }]}>
        {current.label}
      </Text>
    </ScalePressable>
  );
};

export const SkillList = ({
  character,
  onUpdateSkillLevel,
  onShowDescription,
}: SkillListProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  // Carga e Exaustão mudam como cada teste é rolado.
  const { category } = loadMetrics(character);

  const handleCycleLevel = (
    skillName: string,
    currentLevel: ProficiencyLevel,
  ) => {
    // Cicla entre 0, 1, 2, 3 e volta para 0
    const nextLevel = ((currentLevel + 1) % 4) as ProficiencyLevel;
    onUpdateSkillLevel(skillName, nextLevel);
  };

  return (
    <View style={styles.groupsWrapper}>
      {SKILL_GROUPS.map((group) => {
        const attrName = group.attribute as AttributeName;
        const attrMod = character.attributes[attrName]?.modifier || 0;
        const formattedMod = attrMod >= 0 ? `+${attrMod}` : `${attrMod}`;

        return (
          <View key={group.attribute} style={styles.groupContainer}>
            {/* CABEÇALHO DO GRUPO (ATRIBUTO) [cite: 13, 20] */}
            <View style={styles.groupHeader}>
              <Text style={styles.attributeLabel}>
                {group.attribute}{" "}
                <Text style={styles.modTextHighlight}>{formattedMod}</Text>
              </Text>
              <View style={styles.line} />
            </View>

            <View style={styles.skillsListContainer}>
              {group.skills.map((skillName) => {
                // Busca o nível da perícia no objeto do personagem
                const skillData = character.skills?.find(
                  (s) => s.name === skillName,
                );
                const currentLevel = Math.max(
                  0,
                  Math.min(3, skillData?.level || 0),
                ) as ProficiencyLevel;

                // Cálculo de Pharos: Modificador + (Nível * 2)
                const skillTotal = attrMod + currentLevel * 2;
                const formattedTotal =
                  skillTotal >= 0 ? `+${skillTotal}` : `${skillTotal}`;

                return (
                  <View key={skillName} style={styles.skillRow}>
                    <View style={styles.skillInfo}>
                      <ProficiencyBadge
                        level={currentLevel}
                        onPress={() =>
                          handleCycleLevel(skillName, currentLevel)
                        }
                      />

                      <TouchableOpacity
                        onPress={() => onShowDescription(skillName)}
                        activeOpacity={0.6}
                      >
                        <Text style={styles.skillNameText}>{skillName}</Text>
                      </TouchableOpacity>
                    </View>

                    {(() => {
                      const penalty = skillCheckPenalty(
                        skillName,
                        group.attribute,
                        category,
                        character.exhaustionLevel,
                      );
                      if (!penalty) return null;
                      const chip = chipFor(colors, penalty === "auto-fail" ? "error" : "warning");
                      return (
                        <View
                          style={[styles.penaltyChip, chip]}
                          accessibilityLabel={penalty === "auto-fail" ? "Falha automática" : "Desvantagem"}
                        >
                          <Text style={[styles.penaltyText, { color: chip.color }]}>
                            {penalty === "auto-fail" ? "Falha" : "Desv."}
                          </Text>
                        </View>
                      );
                    })()}
                    <View style={styles.totalContainer}>
                      <Text style={styles.totalText}>{formattedTotal}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const getStyles = (colors: any) =>
  StyleSheet.create({
    groupsWrapper: { gap: 28 },
    penaltyChip: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, marginRight: 8 },
    penaltyText: { fontSize: 10, fontWeight: "bold", textTransform: "uppercase" },
    groupContainer: { gap: 12 },
    groupHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
    attributeLabel: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 1.2,
    },
    modTextHighlight: { color: colors.primary },
    line: { flex: 1, height: 1, backgroundColor: colors.border },

    // Lista em formato de linhas (mais legível para badges)
    skillsListContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    skillRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    skillInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    skillNameText: {
      fontSize: 15,
      color: colors.text,
      fontWeight: "500",
    },

    // Badge Styles
    badgeContainer: {
      width: 34,
      height: 22,
      borderRadius: 4,
      borderWidth: 1,
      borderStyle: "solid",
      justifyContent: "center",
      alignItems: "center",
    },
    badgeText: {
      fontSize: 10,
      fontWeight: "bold",
    },

    // Total Bonus Style
    totalContainer: {
      backgroundColor: colors.inputBg,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      minWidth: 35,
      alignItems: "center",
    },
    totalText: {
      fontSize: 14,
      fontWeight: "bold",
      color: colors.primary,
    },
  });
