import { DiceRoller } from "@/components/rpg/DiceRoller";
import { chipFor, MOTION, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import {
  motionDuration,
  reducedTransition,
  useRollFeedback,
  type RollOutcome,
} from "@/utils/motion";
import { computeRingCircumference } from "@/utils/motionMath";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useRef, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Polygon } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const DICE_RING_SIZE = 120;
const DICE_RING_RADIUS = 57;
const DICE_RING_CIRCUMFERENCE = computeRingCircumference(DICE_RING_RADIUS);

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
  const ringDashOffset = useSharedValue(DICE_RING_CIRCUMFERENCE);

  const ringAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: ringDashOffset.value,
  }));

  const handleRollResult = (sides: number, result: number) => {
    const outcome = triggerRollFeedback(sides, result);
    setLastRoll(result);
    setLastOutcome(outcome);
    const sweepMs = motionDuration(300, isReducedMotion);
    if (sweepMs === 0) {
      ringDashOffset.value = 0;
    } else {
      ringDashOffset.value = DICE_RING_CIRCUMFERENCE;
      ringDashOffset.value = withTiming(0, {
        duration: sweepMs,
        easing: Easing.out(Easing.cubic),
      });
    }
    rollSeqRef.current += 1;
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

  const circleBorderColor =
    lastOutcome === "critical"
      ? colors.success
      : lastOutcome === "fumble"
        ? colors.error
        : accentColor;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {showStatusBar && (
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      )}

      {/* --- RESULTADO DESTAQUE --- */}
      <View style={styles.resultContainer}>
        <Text style={styles.resultLabel}>{resultLabel}</Text>
        <Animated.View style={[styles.valueCircle, resultAnimStyle]}>
          <Svg
            width={DICE_RING_SIZE}
            height={DICE_RING_SIZE}
            viewBox={`0 0 ${DICE_RING_SIZE} ${DICE_RING_SIZE}`}
            style={styles.diceSvgRing}
          >
            <Polygon
              points="60,12 102,36 102,84 60,108 18,84 18,36"
              stroke={circleBorderColor}
              strokeOpacity="0.22"
              strokeWidth={1.5}
              fill="none"
            />
            <Circle
              cx={DICE_RING_SIZE / 2}
              cy={DICE_RING_SIZE / 2}
              r={DICE_RING_RADIUS}
              stroke={colors.border}
              strokeWidth={3}
              fill="none"
            />
            <AnimatedCircle
              cx={DICE_RING_SIZE / 2}
              cy={DICE_RING_SIZE / 2}
              r={DICE_RING_RADIUS}
              stroke={circleBorderColor}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${DICE_RING_CIRCUMFERENCE}`}
              animatedProps={ringAnimatedProps}
              fill="none"
            />
          </Svg>
          <Text style={styles.resultValue}>
            {lastRoll !== null ? lastRoll : "?"}
          </Text>
        </Animated.View>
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
                {lastOutcome === "critical"
                  ? "CRÍTICO MÁXIMO!"
                  : "FALHA CRÍTICA!"}
              </Text>
            </View>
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
    resultLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      textTransform: "uppercase",
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 16,
    },
    valueCircle: {
      width: DICE_RING_SIZE,
      height: DICE_RING_SIZE,
      borderRadius: DICE_RING_SIZE / 2,
      backgroundColor: colors.inputBg,
      alignItems: "center",
      justifyContent: "center",
    },
    diceSvgRing: {
      position: "absolute",
      transform: [{ rotate: "-90deg" }],
    },
    resultValue: {
      fontSize: 56,
      fontWeight: "900",
      color: colors.text,
      includeFontPadding: false,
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
