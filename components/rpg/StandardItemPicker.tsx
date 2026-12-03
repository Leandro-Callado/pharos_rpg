import { RpgIcon } from "@/components/ui/RpgIcon";
import { RADIUS, SPACE, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import type { SupplyKind } from "@/types/rpg";
import { formatWeight, SUPPLY_GROUPS, SUPPLY_INFO } from "@/utils/supplyRules";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface StandardItemPickerProps {
  /** Item padrão escolhido; `null` quando é um item personalizado. */
  selected: SupplyKind | null;
  /** Quanto de cada item padrão já há na mochila. */
  owned: Partial<Record<SupplyKind, number>>;
  onSelect: (kind: SupplyKind) => void;
  onCustom: () => void;
}

/** Grade de itens padrão por grupo, com ícone, peso e quantidade na mochila. */
export const StandardItemPicker = ({ selected, owned, onSelect, onCustom }: StandardItemPickerProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.wrapper}>
      {SUPPLY_GROUPS.map((group) => (
        <View key={group.label} style={styles.group}>
          <Text style={styles.groupLabel}>{group.label}</Text>
          <View style={styles.grid}>
            {group.kinds.map((kind) => {
              const info = SUPPLY_INFO[kind];
              const isSelected = selected === kind;
              const count = owned[kind] ?? 0;
              const ink = isSelected ? colors.onPrimary : colors.text;
              return (
                <TouchableOpacity
                  key={kind}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${info.name}, ${formatWeight(info.weight)}${count ? `, ${count} na mochila` : ""}`}
                  style={[styles.tile, isSelected && styles.tileSelected]}
                  onPress={() => onSelect(kind)}
                >
                  {count > 0 && (
                    <View style={[styles.count, isSelected && styles.countSelected]}>
                      <Text style={[styles.countText, isSelected && { color: colors.primary }]}>×{count}</Text>
                    </View>
                  )}
                  <RpgIcon name={info.icon} size={20} color={isSelected ? colors.onPrimary : colors.primary} />
                  <Text style={[styles.name, { color: ink }]} numberOfLines={2}>
                    {info.shortName ?? info.name}
                  </Text>
                  <Text style={[styles.weight, isSelected && { color: colors.onPrimary }]}>
                    {formatWeight(info.weight)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>ou</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: selected === null }}
        style={[styles.custom, selected === null && styles.customSelected]}
        onPress={onCustom}
      >
        <Ionicons
          name="create-outline"
          size={18}
          color={selected === null ? colors.primary : colors.textSecondary}
        />
        <Text style={[styles.customText, selected === null && { color: colors.primary }]}>
          Item personalizado
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    wrapper: { gap: SPACE.sm + 2 },
    group: { gap: SPACE.xs + 2 },
    groupLabel: {
      fontSize: 11,
      fontWeight: "bold",
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSecondary,
    },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    // Quatro por linha, compactos.
    tile: {
      flexBasis: "22%",
      flexGrow: 1,
      maxWidth: "24%",
      minHeight: 64,
      alignItems: "center",
      justifyContent: "center",
      gap: 1,
      paddingVertical: SPACE.xs + 2,
      paddingHorizontal: SPACE.xs,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBg,
    },
    tileSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    name: { fontSize: 11, fontWeight: "bold", textAlign: "center" },
    weight: { fontSize: 9, color: colors.textSecondary },
    count: {
      position: "absolute",
      top: 3,
      right: 3,
      paddingHorizontal: 4,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.primary,
    },
    countSelected: { backgroundColor: colors.onPrimary },
    countText: { fontSize: 9, fontWeight: "bold", color: colors.onPrimary },
    dividerRow: { flexDirection: "row", alignItems: "center", gap: SPACE.sm },
    dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
    dividerText: { fontSize: 12, color: colors.textSecondary },
    custom: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.sm,
      paddingVertical: SPACE.sm + 2,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
    },
    customSelected: { borderColor: colors.primary, borderStyle: "solid" },
    customText: { fontSize: 14, fontWeight: "bold", color: colors.textSecondary },
  });
