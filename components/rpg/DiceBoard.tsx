import { DiceRoller } from "@/components/rpg/DiceRoller";
import { PolyhedralDieSvg } from "@/components/rpg/PolyhedralDieSvg";
import { chipFor, MOTION, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { useDiceAnimationMode } from "@/hooks/useDiceAnimationMode";
import {
  buildScrambleSequence,
  shouldAnimateDiceRoll,
  type DiceAnimationMode,
} from "@/utils/diceVisuals";
import {
  reducedTransition,
  useRollFeedback,
  type RollOutcome,
} from "@/utils/motion";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

const DICE_RING_SIZE = 132;
const SCRAMBLE_STEP_TIMES_MS = [70, 140, 210, 285, 365];
const SCRAMBLE_SETTLE_MS = 445;

const ANIMATION_MODES: { id: DiceAnimationMode; label: string; a11y: string }[] = [
  { id: "all", label: "Ativo", a11y: "Animar todas as rolagens" },
  {
    id: "critical_only",
    label: "Críticos",
    a11y: "Animar apenas críticos (1 ou máximo do dado)",
  },
  { id: "off", label: "Off", a11y: "Desativar animação dos dados" },
];

interface RollEntry {
  id: number;
  dice: string;
  val: number;
  outcome: RollOutcome;
}

export interface DiceBoardProps {
  accentColor: string;
  buttonFillColor: string;
  buttonInkColor: string;
  resultLabel?: string;
  historyTitle?: string;
  emptyText?: string;
  showStatusBar?: boolean;
}

/**
 * Mesa de rolagem compartilhada entre Jogador e Mestre, preservando apenas os
 * acentos e preenchimentos da paleta de cada papel.
 */
export function DiceBoard({
  accentColor,
  buttonFillColor,
  buttonInkColor,
  resultLabel = "Resultado",
  historyTitle = "Histórico Recente",
  emptyText = "Role os dados para começar",
  showStatusBar = false,
}: DiceBoardProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const { mode, setMode } = useDiceAnimationMode();
  const {
    isReducedMotion,
    resultAnimStyle,
    historyRowEntering,
    triggerRollFeedback,
  } = useRollFeedback();

  const rollSeqRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const skipPendingRef = useRef<(() => void) | null>(null);

  const [history, setHistory] = useState<RollEntry[]>([]);
  const [lastSides, setLastSides] = useState<number>(20);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastOutcome, setLastOutcome] = useState<RollOutcome>("normal");
  const [isRolling, setIsRolling] = useState(false);
  const [spinKey, setSpinKey] = useState(0);
  const [impactKey, setImpactKey] = useState(0);

  const clearPendingTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
    skipPendingRef.current = null;
  }, []);

  useEffect(() => clearPendingTimers, [clearPendingTimers]);

  const settleRoll = useCallback(
    (
      sides: number,
      result: number,
      triggerImpactBurst: boolean,
      alsoSpinOnBurst: boolean,
    ) => {
      setIsRolling(false);
      setLastSides(sides);
      setLastRoll(result);
      const outcome = triggerRollFeedback(sides, result);
      setLastOutcome(outcome);

      if (alsoSpinOnBurst) {
        setSpinKey((prev) => prev + 1);
      }
      if (triggerImpactBurst) {
        setImpactKey((prev) => prev + 1);
      }

      rollSeqRef.current += 1;
      const entryId = rollSeqRef.current;
      setHistory((prev) =>
        [
          { id: entryId, dice: `d${sides}`, val: result, outcome },
          ...prev,
        ].slice(0, 10),
      );
    },
    [triggerRollFeedback],
  );

  const handleRollResult = (sides: number, result: number) => {
    clearPendingTimers();
    const seq = rollSeqRef.current + 1;
    rollSeqRef.current = seq;

    const decision = shouldAnimateDiceRoll({
      mode,
      isReducedMotion,
      sides,
      result,
    });

    setLastSides(sides);

    if (!decision.rollSpin) {
      // Modo Off, ReducedMotion ou Críticos (em 1/máx gira na hora com destaque; nos comuns é instantâneo)
      settleRoll(sides, result, decision.impactBurst, decision.impactBurst);
      return;
    }

    const sequence = buildScrambleSequence(
      sides,
      result,
      SCRAMBLE_STEP_TIMES_MS.length + 1,
    );

    setIsRolling(true);
    setLastOutcome("normal");
    setSpinKey((prev) => prev + 1);
    setLastRoll(sequence[0] ?? result);

    skipPendingRef.current = () => {
      if (rollSeqRef.current !== seq) return;
      clearPendingTimers();
      settleRoll(sides, result, decision.impactBurst, false);
    };

    SCRAMBLE_STEP_TIMES_MS.forEach((delay, index) => {
      const value = sequence[index + 1];
      if (value === undefined) return;
      const timer = setTimeout(() => {
        if (rollSeqRef.current !== seq) return;
        setLastRoll(value);
      }, delay);
      timersRef.current.push(timer);
    });

    const settleTimer = setTimeout(() => {
      if (rollSeqRef.current !== seq) return;
      clearPendingTimers();
      settleRoll(sides, result, decision.impactBurst, false);
    }, SCRAMBLE_SETTLE_MS);
    timersRef.current.push(settleTimer);
  };

  const handleSkipRoll = () => {
    if (isRolling && skipPendingRef.current) {
      skipPendingRef.current();
    }
  };

  const outcomeChip =
    lastOutcome === "critical"
      ? chipFor(colors, "success")
      : lastOutcome === "fumble"
        ? chipFor(colors, "error")
        : null;

  const criticalBadgeLabel =
    lastOutcome === "critical"
      ? lastSides === 20
        ? "20 NATURAL! CRÍTICO!"
        : "CRÍTICO MÁXIMO!"
      : lastSides === 20
        ? "1 NATURAL — FALHA CRÍTICA!"
        : "FALHA CRÍTICA!";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {showStatusBar && (
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      )}

      {/* --- RESULTADO DESTAQUE --- */}
      <View style={styles.resultContainer}>
        <View style={styles.resultHeaderRow}>
          <Text style={styles.resultLabel}>
            {resultLabel} · D{lastSides}
          </Text>
          <View style={styles.modeSwitch}>
            {ANIMATION_MODES.map((item) => {
              const selected = mode === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.a11y}
                  accessibilityState={{ selected }}
                  onPress={() => setMode(item.id)}
                  style={[
                    styles.modePill,
                    selected && {
                      backgroundColor: buttonFillColor,
                      borderColor: buttonFillColor,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.modePillText,
                      {
                        color: selected ? buttonInkColor : colors.textSecondary,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRolling ? "Toque para pular a animação do dado" : `Resultado D${lastSides}`
          }
          onPress={handleSkipRoll}
        >
          <Animated.View style={[styles.valueStage, resultAnimStyle]}>
            <PolyhedralDieSvg
              sides={lastSides}
              size={DICE_RING_SIZE}
              displayText={lastRoll !== null ? lastRoll : "?"}
              isRolling={isRolling}
              spinKey={spinKey}
              impactKey={impactKey}
              outcome={lastOutcome}
              accentColor={accentColor}
              colors={colors}
            />
          </Animated.View>
        </Pressable>

        <View style={styles.outcomeSlot}>
          {isRolling ? (
            <Text style={styles.rollingHint}>Rolando d{lastSides}... (toque para pular)</Text>
          ) : (
            outcomeChip && (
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
                  {criticalBadgeLabel}
                </Text>
              </View>
            )
          )}
        </View>
      </View>

      <View style={styles.diceSection}>
        <Text style={styles.sectionTitle}>Mesa de Dados</Text>
        <DiceRoller
          onRoll={handleRollResult}
          color={buttonFillColor}
          inkColor={buttonInkColor}
        />
      </View>

      {/* --- HISTÓRICO --- */}
      <View style={styles.historySection}>
        <View style={styles.historyHeader}>
          <MaterialCommunityIcons name="history" size={20} color={accentColor} />
          <Text style={styles.historyTitle}>{historyTitle}</Text>
        </View>

        <View style={styles.historyList}>
          {history.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="dice-multiple-outline"
                size={40}
                color={colors.border}
              />
              <Text style={styles.emptyText}>{emptyText}</Text>
            </View>
          ) : (
            history.map((h) => (
              <Animated.View
                key={h.id}
                entering={historyRowEntering}
                layout={reducedTransition(isReducedMotion, MOTION.press)}
                style={styles.historyRow}
              >
                <View style={styles.diceIconBox}>
                  <Text style={[styles.historyDice, { color: accentColor }]}>
                    {h.dice}
                  </Text>
                </View>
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

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingBottom: 40 },

    resultContainer: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      padding: 24,
      alignItems: "center",
      marginBottom: 32,
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 4,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
    },
    resultHeaderRow: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    resultLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      textTransform: "uppercase",
      fontWeight: "900",
      letterSpacing: 1.8,
    },
    modeSwitch: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.inputBg,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 3,
      gap: 4,
    },
    modePill: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.inputBg,
    },
    modePillText: {
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    valueStage: {
      width: DICE_RING_SIZE,
      height: DICE_RING_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    rollingHint: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: "600",
    },
    outcomeSlot: {
      minHeight: 36,
      marginTop: 10,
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

    diceSection: {
      marginBottom: 32,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 1.5,
      marginBottom: 16,
    },

    historySection: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    historyHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 20,
    },
    historyTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
    },
    historyList: { gap: 12, overflow: "hidden" },
    historyRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 8,
    },
    diceIconBox: {
      backgroundColor: colors.inputBg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    historyDice: {
      fontSize: 12,
      fontWeight: "bold",
      textTransform: "uppercase",
    },
    dots: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 12,
    },
    historyValue: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.text,
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      gap: 12,
    },
    emptyText: {
      textAlign: "center",
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: "500",
    },
  });
