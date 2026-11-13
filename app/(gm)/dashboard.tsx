import { chipFor, MOTION } from "@/constants/design-tokens";
import {
  reducedTransition,
  rollRowEntering,
  useRollFeedback,
  type RollOutcome,
} from "@/utils/motion";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

// Contexto e Componentes
import { DiceRoller } from "@/components/rpg/DiceRoller";
import { useTheme } from "@/context/ThemeContext";

interface RollEntry {
  id: number;
  dice: string;
  val: number;
  outcome: RollOutcome;
}

export default function GMDashboard() {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const {
    isReducedMotion,
    resultAnimStyle,
    historyRowEntering,
    triggerRollFeedback,
  } = useRollFeedback();
  const rollSeqRef = useRef(0);

  const [history, setHistory] = useState<RollEntry[]>([]);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastOutcome, setLastOutcome] = useState<RollOutcome>("normal");

  const handleRollResult = (sides: number, result: number) => {
    const outcome = triggerRollFeedback(sides, result);
    setLastRoll(result);
    setLastOutcome(outcome);
    rollSeqRef.current += 1;
    // Adiciona ao topo e limita a 10 itens
    setHistory((prev) =>
      [
        { id: rollSeqRef.current, dice: `d${sides}`, val: result, outcome },
        ...prev,
      ].slice(0, 10),
    );
  };

  const outcomeChip =
    lastOutcome === "critical"
      ? chipFor(colors, "success")
      : lastOutcome === "fumble"
        ? chipFor(colors, "error")
        : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* --- RESULTADO DESTAQUE --- */}
      <View style={styles.resultContainer}>
        <Text style={styles.resultLabel}>Último Resultado</Text>
        <Animated.Text style={[styles.resultValue, resultAnimStyle]}>
          {lastRoll !== null ? lastRoll : "-"}
        </Animated.Text>
        <View style={styles.outcomeSlot}>
          {outcomeChip && (
            <View
              style={[
                styles.outcomeBadge,
                {
                  backgroundColor: outcomeChip.backgroundColor,
                  borderColor: outcomeChip.borderColor,
                },
              ]}
            >
              <Text style={[styles.outcomeText, { color: outcomeChip.color }]}>
                {lastOutcome === "critical" ? "CRÍTICO MÁXIMO!" : "FALHA CRÍTICA!"}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Mesa de Dados</Text>

      {/* Componente Reutilizável (Vinho do Mestre) */}
      <DiceRoller
        onRoll={handleRollResult}
        color={colors.gmFill}
        inkColor={colors.onGmFill}
      />

      {/* --- HISTÓRICO --- */}
      <View style={styles.historySection}>
        <View style={styles.historyHeader}>
          <MaterialCommunityIcons
            name="history"
            size={20}
            color={colors.textSecondary}
          />
          <Text style={styles.sectionTitle}>Histórico de Rolagens</Text>
        </View>

        <View style={styles.historyList}>
          {history.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum dado rolado ainda.</Text>
          ) : (
            history.map((h) => (
              <Animated.View
                key={h.id}
                entering={historyRowEntering}
                layout={reducedTransition(isReducedMotion, MOTION.press)}
                style={styles.historyRow}
              >
                <Text style={styles.historyDice}>{h.dice}</Text>
                <View style={styles.dots} />
                <Text style={styles.historyValue}>{h.val}</Text>
              </Animated.View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20 },

    // Placar Principal
    resultContainer: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 30,
      alignItems: "center",
      marginBottom: 30,
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 4, // Sombra mais forte para destaque
    },
    resultLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      textTransform: "uppercase",
      fontWeight: "bold",
      letterSpacing: 1,
    },
    resultValue: {
      fontSize: 80,
      fontWeight: "bold",
      color: colors.gmAccent, // vinho do mestre, não o primary do jogador
      includeFontPadding: false,
    },
    outcomeSlot: {
      minHeight: 36,
      marginTop: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    outcomeBadge: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
    },
    outcomeText: {
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 1,
    },

    sectionTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 16,
    },

    // Histórico
    historySection: {
      marginTop: 30,
      backgroundColor: colors.inputBg,
      borderRadius: 16,
      padding: 16,
      overflow: "hidden",
    },
    historyHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 10,
    },
    historyList: { gap: 8, overflow: "hidden" },
    historyRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
      borderBottomWidth: 1,
      borderBottomColor: colors.border, // 1 px sólido: o design não usa borda translúcida
    },
    historyDice: {
      fontSize: 16,
      color: colors.textSecondary,
      fontWeight: "bold",
      textTransform: "uppercase",
    },
    dots: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 10,
      borderStyle: "dotted",
      borderWidth: 1, // Simula pontilhado se supported ou linha sólida sutil
    },
    historyValue: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
    },
    emptyText: {
      textAlign: "center",
      color: colors.textSecondary,
      fontStyle: "italic",
      marginTop: 10,
    },
  });
