import { EditCharacterModal } from "@/components/modals/EditCharacterModal";
import { ScalePressable } from "@/components/ui/ScalePressable";
import {
  PALETTE_LABELS,
  PALETTES,
  RADIUS,
  SPACE,
  TYPE,
  buttonStyle,
  type Palette,
  type PaletteId,
} from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext";
import {
  exportCharacterToClipboard,
  importCharacterFromClipboard,
} from "@/utils/characterClipboard";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

interface MenuRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
  colors: Palette;
  styles: ReturnType<typeof getStyles>;
  showDivider?: boolean;
}

function MenuRow({
  icon,
  label,
  subtitle,
  onPress,
  colors,
  styles,
  showDivider = false,
}: MenuRowProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      activeOpacity={0.75}
      style={[styles.row, showDivider && styles.rowDivider]}
    >
      <View style={styles.rowLeft}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <View style={styles.rowTextWrap}>
          <Text style={styles.rowTitle}>{label}</Text>
          {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

export default function PlayerMoreScreen() {
  const router = useRouter();
  const { colors, isDark, palette, setPalette, toggleTheme } = useTheme();
  const { character, importCharacter } = useCharacter();
  const { showAlert } = useAlert();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [editVisible, setEditVisible] = useState(false);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryInfo}>
          <Text style={styles.summaryName}>{character.name}</Text>
          <Text style={styles.summaryMeta}>
            {character.class || "Sem Classe"} • Nível {character.level || 1}
          </Text>
        </View>
        <ScalePressable
          haptic="light"
          onPress={() => setEditVisible(true)}
          style={[styles.editChip, buttonStyle(colors, "primary", "ghost")]}
        >
          <Ionicons name="create-outline" size={16} color={colors.chipText} />
          <Text style={[styles.editChipText, { color: colors.chipText }]}>
            Editar
          </Text>
        </ScalePressable>
      </View>

      <Text style={styles.groupTitle}>Personagem</Text>
      <View style={styles.groupCard}>
        <MenuRow
          icon="school-outline"
          label="Perícias & Biografia"
          subtitle="Treinamentos e história do personagem"
          onPress={() => router.push("/(player)/biography")}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="paw-outline"
          label="Companheiro"
          subtitle={
            character.pet
              ? `${character.pet.name} • ${character.pet.species}`
              : "Adicionar ou gerenciar pet"
          }
          onPress={() => router.push("/(player)/pet")}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="download-outline"
          label="Importar ficha"
          subtitle="Carregar JSON da área de transferência"
          onPress={() => importCharacterFromClipboard(importCharacter, showAlert)}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="share-social-outline"
          label="Exportar ficha"
          subtitle="Copiar ficha para enviar ao mestre"
          onPress={() => exportCharacterToClipboard(character, showAlert)}
          colors={colors}
          styles={styles}
        />
      </View>

      <Text style={styles.groupTitle}>Ferramentas & Mesa</Text>
      <View style={styles.groupCard}>
        <MenuRow
          icon="map-outline"
          label="Campanhas da Mesa"
          subtitle="Entrar com convite, vincular ficha e ver diário"
          onPress={() => router.push("/(player)/my-campaigns")}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="compass-outline"
          label="Descobertas"
          subtitle="Bestiário, Herbário e anotações de campo"
          onPress={() => router.push("/(player)/discoveries")}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="book-outline"
          label="Grimório"
          subtitle={`${character.grimoire?.length || 0} magias aprendidas`}
          onPress={() => router.push("/(player)/grimoire")}
          colors={colors}
          styles={styles}
          showDivider
        />
        <MenuRow
          icon="dice-outline"
          label="Rolar dados"
          subtitle="D4, D6, D8, D10, D12, D20 e D100"
          onPress={() => router.push("/(player)/dices")}
          colors={colors}
          styles={styles}
        />
      </View>

      <Text style={styles.groupTitle}>Aparência</Text>
      <View style={styles.groupCard}>
        <View style={[styles.row, styles.rowDivider]}>
          <View style={styles.rowLeft}>
            <Ionicons
              name={isDark ? "moon-outline" : "sunny-outline"}
              size={20}
              color={colors.primary}
            />
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Modo {isDark ? "Escuro" : "Claro"}</Text>
              <Text style={styles.rowSub}>Paleta ativa: {PALETTE_LABELS[palette]}</Text>
            </View>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={toggleTheme}
            style={[styles.modeToggleBtn, buttonStyle(colors, "primary", "solid")]}
          >
            <Text style={[styles.modeToggleText, { color: colors.onPrimary }]}>
              {isDark ? "Usar Claro" : "Usar Escuro"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.paletteGrid}>
          {PALETTE_IDS.map((id) => {
            const active = id === palette;
            const style = buttonStyle(colors, "primary", active ? "solid" : "disabled");
            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setPalette(id)}
                style={[styles.palettePill, style]}
              >
                <Text style={[styles.palettePillText, { color: style.color }]}>
                  {PALETTE_LABELS[id]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <Text style={styles.groupTitle}>Perfil</Text>
      <View style={styles.groupCard}>
        <MenuRow
          icon="swap-horizontal-outline"
          label="Trocar de Papel"
          subtitle="Voltar para escolha entre Jogador e Mestre"
          onPress={() => router.replace("/")}
          colors={colors}
          styles={styles}
        />
      </View>

      <EditCharacterModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
      />
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.sm },
    summaryCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: SPACE.md,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.lg,
      marginBottom: SPACE.xs,
    },
    summaryInfo: { flex: 1, gap: 2 },
    summaryName: { fontSize: TYPE.h2, fontWeight: "700", color: colors.text },
    summaryMeta: { fontSize: TYPE.label, color: colors.textSecondary },
    editChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.xs,
      paddingHorizontal: SPACE.md,
      paddingVertical: SPACE.sm,
      borderRadius: RADIUS.pill,
    },
    editChipText: { fontSize: TYPE.label, fontWeight: "700" },
    groupTitle: {
      fontSize: TYPE.label,
      fontWeight: "700",
      color: colors.textSecondary,
      textTransform: "uppercase",
      marginTop: SPACE.sm,
      marginBottom: 2,
    },
    groupCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: SPACE.lg,
      paddingVertical: SPACE.md,
      minHeight: 52,
      gap: SPACE.md,
    },
    rowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    rowLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.md,
      flex: 1,
    },
    rowTextWrap: { flex: 1, gap: 2 },
    rowTitle: { fontSize: TYPE.body, fontWeight: "600", color: colors.text },
    rowSub: { fontSize: TYPE.label, color: colors.textSecondary },
    modeToggleBtn: {
      paddingHorizontal: SPACE.md,
      paddingVertical: SPACE.sm,
      borderRadius: RADIUS.md,
    },
    modeToggleText: { fontSize: TYPE.label, fontWeight: "700" },
    paletteGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: SPACE.sm,
      padding: SPACE.md,
    },
    palettePill: {
      paddingHorizontal: SPACE.md,
      paddingVertical: SPACE.sm,
      borderRadius: RADIUS.md,
    },
    palettePillText: { fontSize: TYPE.label, fontWeight: "600" },
  });
