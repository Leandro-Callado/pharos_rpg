import { useTheme } from "@/context/ThemeContext";
import { chipFor, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { EquipmentItem } from "@/types/rpg";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AvatarPortrait } from "../ui/AvatarPortrait";
import { RpgIcon, type RpgIconName } from "../ui/RpgIcon";

interface EquipSlotProps {
  label: string;
  item: EquipmentItem;
  icon: keyof typeof Ionicons.glyphMap;
  /** Ícone sem imagem: próprio do RpgIcon ou nome de MaterialCommunityIcons. */
  mciIcon?: RpgIconName;
  type: "weapon" | "defense";
  onPress: () => void;
}

export const EquipSlot = ({
  label,
  item,
  icon,
  mciIcon,
  type,
  onPress,
}: EquipSlotProps) => {
  const { colors } = useTheme();
  const isEmpty = !item.name || item.name === "Vazio";
  const styles = useMemo(() => getStyles(colors, isEmpty), [colors, isEmpty]);
  const fallbackIcon: RpgIconName =
    mciIcon ?? (type === "weapon" ? "sword" : "shield-outline");

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.row}>
        <View style={styles.imageWrapper}>
          {item.image ? (
            <AvatarPortrait imageUrl={item.image} size={40} />
          ) : (
            <View style={styles.iconPlaceholder}>
              <RpgIcon
                name={fallbackIcon}
                size={22}
                color={isEmpty ? colors.iconDefault : colors.primary}
              />
            </View>
          )}
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.itemName} numberOfLines={2}>
            {isEmpty ? "Vazio" : item.name}
          </Text>
          <View style={styles.labelRow}>
            <Ionicons
              name={icon}
              size={11}
              color={isEmpty ? colors.text : colors.textSecondary}
            />
            <Text style={styles.label}>{label}</Text>
          </View>
        </View>

        {!isEmpty && (
          <View style={styles.statBadge}>
            <Text style={styles.itemStats}>
              {type === "weapon" ? item.stats : `DEF +${item.defense}`}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const getStyles = (colors: Palette, isEmpty: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isEmpty ? colors.inputBg : colors.surface,
      borderWidth: 1,
      borderColor: isEmpty ? colors.border : colors.primary,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACE.md,
      paddingVertical: SPACE.md,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.md,
    },
    imageWrapper: {
      width: 40,
      height: 40,
      borderRadius: RADIUS.md,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
      overflow: "hidden",
    },
    iconPlaceholder: {
      width: "100%",
      height: "100%",
      justifyContent: "center",
      alignItems: "center",
    },
    textContainer: {
      flex: 1,
      gap: 2,
    },
    itemName: {
      fontSize: TYPE.body,
      fontWeight: "700",
      color: colors.text,
    },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    label: {
      fontSize: TYPE.label,
      fontWeight: "600",
      color: isEmpty ? colors.text : colors.textSecondary,
    },
    statBadge: {
      backgroundColor: colors.chipFill,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.chipBorder,
      paddingHorizontal: SPACE.sm,
      paddingVertical: 4,
      borderRadius: RADIUS.sm,
      alignSelf: "center",
    },
    itemStats: {
      fontSize: TYPE.label,
      fontWeight: "700",
      color: chipFor(colors).color,
    },
  });
