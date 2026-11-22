import { ThemedModal } from "@/components/ui/ThemedModal";
import { chipFor, RADIUS, SPACE } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import type { ShortRestSummary } from "@/utils/restRules";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

interface ShortRestResultModalProps {
  visible: boolean;
  summary: ShortRestSummary | null;
  onClose: () => void;
}

function formatMod(mod: number): string {
  return mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`;
}

/**
 * Exibe os valores individuais rolados no Descanso Curto (PV com Vantagem e Foco 2d4).
 */
export function ShortRestResultModal({
  visible,
  summary,
  onClose,
}: ShortRestResultModalProps) {
  const { colors } = useTheme();
  if (!summary) return null;

  const hpChip = chipFor(colors, "success");
  const focusChip = chipFor(colors, "primary");
  const modLabel = formatMod(summary.conMod);

  return (
    <ThemedModal visible={visible} onClose={onClose} title="Descanso Curto Concluído">
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Vida (PV) */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.inputBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="heart" size={16} color={colors.error} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Vida (PV)</Text>
            </View>
            <View style={[styles.totalPill, hpChip]}>
              <Text style={[styles.totalPillText, { color: hpChip.color }]}>
                +{summary.hpHealed} PV
              </Text>
            </View>
          </View>

          <Text style={[styles.formulaText, { color: colors.textSecondary }]}>
            {summary.level}×d{summary.hitDie} (Vantagem) {modLabel} CON = {summary.hpRolled} rolado · PV atual: {summary.newHp}
          </Text>

          <View style={styles.rollsList}>
            {summary.hpRolls.map((roll, idx) => (
              <View
                key={`hp-roll-${idx}`}
                style={[styles.rollRow, { borderColor: colors.border }]}
              >
                <Text style={[styles.rollLabel, { color: colors.textSecondary }]}>
                  Dado {idx + 1} (d{summary.hitDie})
                </Text>
                <Text style={[styles.rollDetail, { color: colors.text }]}>
                  [{roll.roll1}, {roll.roll2}] →{" "}
                  <Text style={{ fontWeight: "800" }}>{roll.chosen}</Text> {modLabel} ={" "}
                  <Text style={{ fontWeight: "800", color: colors.success }}>{roll.total}</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Foco / Mana */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.inputBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="flash" size={16} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Foco</Text>
            </View>
            <View style={[styles.totalPill, focusChip]}>
              <Text style={[styles.totalPillText, { color: focusChip.color }]}>
                +{summary.focusHealed} Foco
              </Text>
            </View>
          </View>

          <Text style={[styles.formulaText, { color: colors.textSecondary }]}>
            2d4 {modLabel} CON · Foco atual: {summary.newFocus}
          </Text>

          <View style={[styles.rollRow, { borderColor: colors.border }]}>
            <Text style={[styles.rollLabel, { color: colors.textSecondary }]}>Dados (2d4)</Text>
            <Text style={[styles.rollDetail, { color: colors.text }]}>
              [{summary.focusDice[0]}, {summary.focusDice[1]}] {modLabel} ={" "}
              <Text style={{ fontWeight: "800", color: colors.primary }}>
                {summary.focusRolled}
              </Text>
            </Text>
          </View>
        </View>
      </ScrollView>
    </ThemedModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 360,
  },
  content: {
    gap: SPACE.md,
    paddingBottom: SPACE.sm,
  },
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
    gap: SPACE.xs,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACE.sm,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  totalPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  totalPillText: {
    fontSize: 12,
    fontWeight: "800",
  },
  formulaText: {
    fontSize: 12,
    marginBottom: 4,
  },
  rollsList: {
    gap: 6,
  },
  rollRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 6,
    gap: 8,
  },
  rollLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  rollDetail: {
    fontSize: 13,
  },
});
