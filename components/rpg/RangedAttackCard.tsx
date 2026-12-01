import { RpgIcon } from "@/components/ui/RpgIcon";
import { ScalePressable } from "@/components/ui/ScalePressable";
import {
  actionStyle,
  chipFor,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import type { AmmoType, EquipmentItem, Item } from "@/types/rpg";
import {
  AMMO_COST,
  AMMO_ICON,
  AMMO_LABEL,
  countShots,
  countSupply,
  SHOT_ICON,
  SUPPLY_INFO,
} from "@/utils/supplyRules";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

interface RangedAttackCardProps {
  weapon: EquipmentItem;
  ammo: AmmoType;
  backpack: Item[];
  /** A ação padrão do turno ainda está disponível. */
  canAct: boolean;
  onShoot: () => void;
  /** Disparos enviados que esperam a confirmação do servidor (sessão ao vivo). */
  waiting?: number;
}

/** Arma à distância equipada, munição na mochila e o botão de disparo. */
export const RangedAttackCard = ({
  weapon,
  ammo,
  backpack,
  canAct,
  onShoot,
  waiting = 0,
}: RangedAttackCardProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const shots = Math.max(0, countShots(backpack, ammo) - waiting);
  const ready = canAct && shots > 0;
  const button = actionStyle(colors, "standard", ready);
  const details = [weapon.damage, weapon.range].filter(Boolean).join(" • ");
  const status = !canAct
    ? "Ação padrão já usada"
    : shots === 0
      ? "Sem munição na mochila"
      : `${shots} disparo${shots === 1 ? "" : "s"} disponíve${shots === 1 ? "l" : "is"}${
          waiting ? ` • ${waiting} aguardando o servidor` : ""
        }`;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.weaponIcon}>
          <RpgIcon
            name={AMMO_ICON[ammo]}
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.label}>Ataque à distância</Text>
          <Text style={styles.weaponName} numberOfLines={1}>
            {weapon.name}
          </Text>
          {details ? <Text style={styles.details}>{details}</Text> : null}
        </View>
      </View>

      <View style={styles.ammoRow}>
        {AMMO_COST[ammo].map((kind) => {
          const count = countSupply(backpack, kind);
          const chip = chipFor(colors, count > 0 ? undefined : "error");
          return (
            <View
              key={kind}
              style={[styles.ammoChip, chip]}
              accessibilityLabel={`${count} ${count === 1 ? SUPPLY_INFO[kind].singular : SUPPLY_INFO[kind].plural}`}
            >
              <RpgIcon
                name={SUPPLY_INFO[kind].icon}
                size={14}
                color={chip.color}
              />
              <Text style={[styles.ammoText, { color: chip.color }]}>
                {SUPPLY_INFO[kind].name}: {count}
              </Text>
            </View>
          );
        })}
      </View>

      <ScalePressable
        haptic="medium"
        accessibilityRole="button"
        accessibilityLabel={`Disparar com ${weapon.name}`}
        accessibilityHint={`Gasta a ação padrão e 1 disparo de ${AMMO_LABEL[ammo].toLowerCase()}`}
        accessibilityState={{ disabled: !ready }}
        style={[styles.shootBtn, button]}
        onPress={onShoot}
      >
        <RpgIcon name={SHOT_ICON[ammo]} size={18} color={button.color} />
        <Text style={[styles.shootText, { color: button.color }]}>Disparar</Text>
      </ScalePressable>
      <Text style={styles.status}>{status}</Text>
    </View>
  );
};

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACE.md,
      marginBottom: SPACE.lg,
      gap: SPACE.md,
      elevation: 2,
    },
    header: { flexDirection: "row", alignItems: "center", gap: SPACE.md },
    weaponIcon: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerText: { flex: 1 },
    label: {
      fontSize: 11,
      fontWeight: "bold",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    weaponName: { fontSize: 16, fontWeight: "bold", color: colors.text },
    details: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    ammoRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
    ammoChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.xs,
      paddingHorizontal: SPACE.sm,
      paddingVertical: SPACE.xs,
      borderRadius: RADIUS.pill,
    },
    ammoText: { fontSize: 12, fontWeight: "600" },
    shootBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.sm,
      paddingVertical: SPACE.md,
      borderRadius: RADIUS.md,
    },
    shootText: {
      fontSize: TYPE.body,
      fontWeight: "bold",
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    status: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: "center",
      marginTop: -SPACE.xs,
    },
  });
