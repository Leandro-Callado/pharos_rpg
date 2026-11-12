import { ScalePressable } from "@/components/ui/ScalePressable";
import { StatBar } from "@/components/ui/StatBar";
import { TOUCH, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import React, { useMemo } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

const minTouchTarget = Platform.select({
  android: TOUCH.android,
  default: TOUCH.ios,
});

interface ResourceControlProps {
  label: string;
  current: number;
  max: number;
  color: string;
  onIncrement: () => void;
  onDecrement: () => void;
}

export function ResourceControl({
  label,
  current,
  max,
  color,
  onIncrement,
  onDecrement,
}: ResourceControlProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.resourceContainer}>
      <View style={styles.resourceHeader}>
        <Text style={styles.resourceLabel}>{label}</Text>
        <Text style={styles.resourceValues}>
          {current} / {max}
        </Text>
      </View>

      <View style={styles.barWrapper}>
        <StatBar
          current={current}
          max={max}
          color={color}
          backgroundColor={colors.inputBg}
          height={12}
        />
      </View>

      <View style={styles.buttonsRow}>
        <ScalePressable
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`Diminuir ${label}`}
          onPress={onDecrement}
          style={styles.btn}
        >
          <Text style={styles.btnText}>-</Text>
        </ScalePressable>
        <ScalePressable
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label}`}
          onPress={onIncrement}
          style={styles.btn}
        >
          <Text style={styles.btnText}>+</Text>
        </ScalePressable>
      </View>
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    resourceContainer: { marginBottom: 16 },
    resourceHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    resourceLabel: { fontWeight: "600", color: colors.text },
    resourceValues: { color: colors.textSecondary },
    barWrapper: {
      marginBottom: 8,
    },
    buttonsRow: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
    btn: {
      minWidth: minTouchTarget,
      minHeight: minTouchTarget,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnText: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "700",
    },
  });
