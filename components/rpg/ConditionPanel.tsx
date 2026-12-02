import { ScalePressable } from "@/components/ui/ScalePressable";
import { chipFor, RADIUS, SPACE, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import {
  effectiveSpeed,
  formatSpeed,
  LOAD_CATEGORY_INFO,
  type LoadMetrics,
} from "@/utils/encumbranceRules";
import {
  clampExhaustion,
  EXHAUSTION_LEVEL_EFFECTS,
  MAX_EXHAUSTION,
  type ExhaustionLevel,
} from "@/utils/exhaustionRules";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

interface ConditionPanelProps {
  exhaustionLevel: number | undefined;
  load: LoadMetrics;
  /** Sem ele, o nível só é mostrado (ex.: tela de combate). */
  onChangeExhaustion?: (level: number) => void;
}

const formatKg = (kg: number) => `${Number(kg.toFixed(1)).toLocaleString("pt-BR")}kg`;

/** Exaustão, carga e deslocamento: o que pesa sobre o personagem agora. */
export const ConditionPanel = ({ exhaustionLevel, load, onChangeExhaustion }: ConditionPanelProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const level = clampExhaustion(exhaustionLevel);
  const speed = effectiveSpeed(load.category, level);
  const loadInfo = LOAD_CATEGORY_INFO[load.category];
  const loadChip = chipFor(
    colors,
    load.category === "overloaded" ? "error" : load.category === "heavy" ? "warning" : undefined,
  );
  const activeEffects = ([1, 2, 3, 4, 5, 6] as const).filter((n) => n <= level);

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Exaustão</Text>
          <Text style={styles.hint}>
            {level === 0 ? "Sem Exaustão." : `Nível ${level} de ${MAX_EXHAUSTION}`}
          </Text>
        </View>
        {onChangeExhaustion && (
          <ScalePressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel="Reduzir Exaustão"
            disabled={level === 0}
            style={styles.step}
            onPress={() => onChangeExhaustion(level - 1)}
          >
            <Ionicons name="remove" size={18} color={level === 0 ? colors.textSecondary : colors.text} />
          </ScalePressable>
        )}
        <Text style={styles.value} accessibilityLabel={`Exaustão nível ${level}`}>
          {level}
        </Text>
        {onChangeExhaustion && (
          <ScalePressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel="Aumentar Exaustão"
            disabled={level === MAX_EXHAUSTION}
            style={styles.step}
            onPress={() => onChangeExhaustion(level + 1)}
          >
            <Ionicons
              name="add"
              size={18}
              color={level === MAX_EXHAUSTION ? colors.textSecondary : colors.text}
            />
          </ScalePressable>
        )}
      </View>

      {activeEffects.length > 0 && (
        <View style={styles.effects}>
          {activeEffects.map((n) => (
            <Text key={n} style={[styles.effect, n === 6 && { color: colors.error, fontWeight: "bold" }]}>
              {n}. {EXHAUSTION_LEVEL_EFFECTS[n as Exclude<ExhaustionLevel, 0>]}
            </Text>
          ))}
        </View>
      )}

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Carga</Text>
          <Text style={styles.hint}>
            {formatKg(load.currentLoad)} de {formatKg(load.maxLoad)}
          </Text>
        </View>
        <View style={[styles.chip, loadChip]}>
          <Text style={[styles.chipText, { color: loadChip.color }]}>{loadInfo.label}</Text>
        </View>
      </View>
      {load.category !== "light" && <Text style={styles.effect}>{loadInfo.effects}</Text>}
      {!load.hasBackpack && (
        <Text style={styles.effect}>
          Sem Mochila de Couro: a Carga Máxima cai pela metade.
        </Text>
      )}

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={[styles.title, { flex: 1 }]}>Deslocamento</Text>
        <Text style={[styles.value, speed === 0 && { color: colors.error }]}>{formatSpeed(speed)}</Text>
      </View>
    </View>
  );
};

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      marginTop: SPACE.md,
      padding: SPACE.md,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: SPACE.sm,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    title: { fontSize: 14, fontWeight: "bold", color: colors.text },
    hint: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
    value: { minWidth: 20, textAlign: "center", fontSize: 18, fontWeight: "bold", color: colors.text },
    step: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    effects: { gap: 2 },
    effect: { fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
    divider: { height: 1, backgroundColor: colors.border },
    chip: { paddingHorizontal: SPACE.sm, paddingVertical: 2, borderRadius: RADIUS.pill },
    chipText: { fontSize: 11, fontWeight: "bold" },
  });
