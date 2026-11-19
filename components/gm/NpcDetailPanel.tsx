import {
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { NpcTemplate } from "@/types/rpg";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface NpcDetailPanelProps {
  npc: NpcTemplate | null;
  colors: Palette;
  onAddToCombat: (npc: NpcTemplate) => void;
  onEdit: (npc: NpcTemplate) => void;
  onDuplicate: (npc: NpcTemplate) => void;
  onMigrateToCreature?: (npc: NpcTemplate) => void;
}

/**
 * Painel lateral de detalhes do NPC selecionado no Bestiário desktop.
 */
export function NpcDetailPanel({
  npc,
  colors,
  onAddToCombat,
  onEdit,
  onDuplicate,
  onMigrateToCreature,
}: NpcDetailPanelProps) {
  const styles = useMemo(() => getStyles(colors), [colors]);
  const primaryChip = gmButton(colors, "solid");
  const ghostChip = gmButton(colors, "ghost");

  if (!npc) {
    return (
      <View style={styles.emptyCard}>
        <Ionicons name="book-outline" size={32} color={colors.gmAccent} />
        <Text style={styles.emptyTitle}>Selecione uma criatura</Text>
        <Text style={styles.emptySub}>
          Clique em um NPC na lista para ver atributos, ataques e adicioná-lo rapidamente ao encontro.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{npc.name}</Text>
          <Text style={styles.subtitle}>
            {npc.ancestry || "Criatura"} · {npc.class} · Nível {npc.level ?? 1}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.primaryBtn,
            { backgroundColor: primaryChip.backgroundColor, borderColor: primaryChip.borderColor },
          ]}
          onPress={() => onAddToCombat(npc)}
        >
          <Ionicons name="flash-outline" size={16} color={primaryChip.color} />
          <Text style={[styles.primaryBtnText, { color: primaryChip.color }]}>
            Ao Combate
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Vida Máx</Text>
          <Text style={styles.statValue}>{npc.maxHp}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>CA</Text>
          <Text style={styles.statValue}>{npc.armorClass}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Iniciativa</Text>
          <Text style={styles.statValue}>
            {(npc.initiativeBonus ?? 0) >= 0
              ? `+${npc.initiativeBonus ?? 0}`
              : npc.initiativeBonus}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[
            styles.ghostBtn,
            { backgroundColor: ghostChip.backgroundColor, borderColor: ghostChip.borderColor },
          ]}
          onPress={() => onEdit(npc)}
        >
          <Ionicons name="create-outline" size={15} color={ghostChip.color} />
          <Text style={[styles.ghostBtnText, { color: ghostChip.color }]}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.ghostBtn,
            { backgroundColor: ghostChip.backgroundColor, borderColor: ghostChip.borderColor },
          ]}
          onPress={() => onDuplicate(npc)}
        >
          <Ionicons name="copy-outline" size={15} color={ghostChip.color} />
          <Text style={[styles.ghostBtnText, { color: ghostChip.color }]}>Duplicar</Text>
        </TouchableOpacity>
        {onMigrateToCreature && (
          <TouchableOpacity
            style={[
              styles.ghostBtn,
              { backgroundColor: ghostChip.backgroundColor, borderColor: ghostChip.borderColor },
            ]}
            onPress={() => onMigrateToCreature(npc)}
          >
            <Ionicons name="paw-outline" size={15} color={ghostChip.color} />
            <Text style={[styles.ghostBtnText, { color: ghostChip.color }]}>Migrar para Fauna</Text>
          </TouchableOpacity>
        )}
      </View>

      {(npc.weapons?.melee || npc.weapons?.ranged) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Armas</Text>
          {npc.weapons.melee && (
            <Text style={styles.itemText}>
              • {npc.weapons.melee.name} — {npc.weapons.melee.damage} ({npc.weapons.melee.range})
            </Text>
          )}
          {npc.weapons.ranged && (
            <Text style={styles.itemText}>
              • {npc.weapons.ranged.name} — {npc.weapons.ranged.damage} ({npc.weapons.ranged.range})
            </Text>
          )}
        </View>
      )}

      {!!npc.skills?.length && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Habilidades ({npc.skills.length})</Text>
          {npc.skills.map((skill) => (
            <View key={skill.id} style={styles.skillRow}>
              <Text style={styles.skillName}>{skill.name}</Text>
              {!!skill.description && (
                <Text style={styles.skillDesc}>{skill.description}</Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    emptyCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.lg,
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.xs,
    },
    emptyTitle: { color: colors.text, fontSize: TYPE.h2, fontWeight: "700" },
    emptySub: { color: colors.textSecondary, fontSize: TYPE.label, textAlign: "center", lineHeight: 18 },
    panel: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    panelContent: { padding: SPACE.md, gap: SPACE.md },
    header: { flexDirection: "row", alignItems: "center", gap: SPACE.sm },
    title: { color: colors.text, fontSize: TYPE.h1, fontWeight: "800" },
    subtitle: { color: colors.textSecondary, fontSize: TYPE.label },
    primaryBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: RADIUS.md,
      borderWidth: 1,
    },
    primaryBtnText: { fontSize: TYPE.body, fontWeight: "700" },
    statsRow: { flexDirection: "row", gap: SPACE.sm },
    statBox: {
      flex: 1,
      backgroundColor: colors.inputBg,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.sm,
      alignItems: "center",
    },
    statLabel: { color: colors.textSecondary, fontSize: TYPE.label, fontWeight: "700" },
    statValue: { color: colors.text, fontSize: TYPE.h1, fontWeight: "800" },
    actionsRow: { flexDirection: "row", gap: SPACE.sm },
    ghostBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.md,
      borderWidth: 1,
    },
    ghostBtnText: { fontSize: TYPE.label, fontWeight: "700" },
    section: { gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACE.sm },
    sectionTitle: { color: colors.text, fontSize: TYPE.body, fontWeight: "800" },
    itemText: { color: colors.textSecondary, fontSize: TYPE.body },
    skillRow: { gap: 2, paddingVertical: 4 },
    skillName: { color: colors.text, fontSize: TYPE.body, fontWeight: "700" },
    skillDesc: { color: colors.textSecondary, fontSize: TYPE.label, lineHeight: 18 },
  });
