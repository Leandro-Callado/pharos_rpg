import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { actionStyle, chipFor, chipWith, MOTION, type Palette } from "@/constants/design-tokens";
import { Combatant, Skill } from "@/types/rpg";
import { resolveCombatantImage } from "@/utils/combatantImage";
import { useIsReducedMotion } from "@/utils/motion";
import { getActionKey } from "@/utils/rpgUtils";
import { AvatarPortrait } from "../ui/AvatarPortrait";
import { ImageLightboxModal } from "../ui/ImageLightboxModal";

export const CombatantCard = ({ item }: { item: Combatant }) => {
  const [expanded, setExpanded] = useState(false);
  const [hpEditorOpen, setHpEditorOpen] = useState(false);
  const [hpDelta, setHpDelta] = useState("5");
  const [imageOpen, setImageOpen] = useState(false);
  const imageSource = resolveCombatantImage(item);
  const { removeCombatant, updateCombatant, sortCombat } = useCampaign();

  const applyHpDelta = (delta: number) => {
    const clamped = Math.max(0, Math.min(item.hp.max, item.hp.current + delta));
    updateCombatant(item.id, "hp", clamped);
  };

  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const { showAlert } = useAlert();
  const isReducedMotion = useIsReducedMotion();

  const actions = item.turnActions || {
    standard: true,
    bonus: true,
    reaction: true,
  };

  // Tiles P/B/R: disponível = fill e ink declarados na paleta; gasto = neutro do kit.
  const actionTiles = {
    standard: actionStyle(colors, "standard", actions.standard),
    bonus: actionStyle(colors, "bonus", actions.bonus),
    reaction: actionStyle(colors, "reaction", actions.reaction),
  };

  const activeStance = item.stances?.find((s) => s.id === item.activeStanceId);
  const stanceBonus = activeStance?.acBonus || 0;
  const totalAC = (item.armorClass || 10) + stanceBonus;
  // Chips calculados uma vez: chipFor devolve fill, ink e filete já validados.
  const acChip = chipWith(colors, colors.gmAccent);
  const focusChip = chipFor(colors, "focus");

  const toggleAction = (type: "standard" | "bonus" | "reaction") => {
    const newActions = { ...actions, [type]: !actions[type] };
    updateCombatant(item.id, "turnActions", newActions);
  };

  const handleUseSkill = (skill: Skill) => {
    if (item.focus.current < skill.cost) {
      showAlert("Sem Foco", `${item.name} precisa de ${skill.cost} foco.`);
      return;
    }

    if (skill.actionType === "Ação Lendária") {
      const needed = skill.legendaryCost ?? 1;
      const rem = item.legendaryActionsRemaining ?? 0;
      if (rem < needed) {
        showAlert("Sem Ações Lendárias", `${item.name} não possui ações lendárias suficientes.`);
        return;
      }
      updateCombatant(item.id, "focus", item.focus.current - skill.cost);
      updateCombatant(item.id, "legendaryActionsRemaining", rem - needed);
      showAlert(
        "Ação Lendária Usada",
        `${item.name} usou ${skill.name}!\n\n${skill.buffEffect ? `Buff: ${skill.buffEffect}\n` : ""}${skill.description}`,
      );
      return;
    }

    const actionKey = getActionKey(skill.actionType);

    if (actionKey && !actions[actionKey]) {
      showAlert(
        "Ação Indisponível",
        `${item.name} já gastou sua ${skill.actionType || "ação"} neste turno.`,
      );
      return;
    }

    updateCombatant(item.id, "focus", item.focus.current - skill.cost);

    if (actionKey) {
      const newActions = { ...actions, [actionKey]: false };
      updateCombatant(item.id, "turnActions", newActions);
    }

    showAlert(
      skill.isBuff ? "Buff Ativado" : "Habilidade Usada",
      `${item.name} usou ${skill.name}!\n\n${skill.buffEffect ? `Buff: ${skill.buffEffect}\n` : ""}${skill.description}`,
    );
  };

  const handleStanceChange = (newStanceId: string | null) => {
    if (newStanceId !== null) {
      if (item.activeStanceId === newStanceId) return;

      if (!actions.bonus) {
        showAlert(
          "Ação Indisponível",
          "Mudar de postura requer uma Ação Bônus neste turno.",
        );
        return;
      }

      const newActions = { ...actions, bonus: false };
      updateCombatant(item.id, "turnActions", newActions);
    }

    updateCombatant(item.id, "activeStanceId", newStanceId);
  };

  return (
    <Animated.View
      layout={isReducedMotion ? undefined : LinearTransition.duration(MOTION.modal)}
      style={[
        styles.cardContainer,
        item.type === "player" || item.type === "pet"
          ? styles.playerCard
          : styles.npcCard,
      ]}
    >
      <TouchableOpacity
        style={styles.mainRow}
        activeOpacity={0.8}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.initBox}>
          <TextInput
            style={styles.initInput}
            keyboardType="numeric"
            value={String(item.initiative)}
            onChangeText={(t) =>
              updateCombatant(item.id, "initiative", Number(t))
            }
            onBlur={sortCombat}
            selectTextOnFocus
          />
          <Text style={styles.tinyLabel}>INI</Text>
        </View>

        {imageSource && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Ampliar imagem de ${item.name}`}
            onPress={() => setImageOpen(true)}
            style={{ marginLeft: 8 }}
          >
            <AvatarPortrait imageSource={imageSource} size={38} name={item.name} />
          </TouchableOpacity>
        )}

        <View style={styles.infoCol}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <View style={styles.badgeRow}>
            <View style={[styles.miniBadge, acChip]}>
              <MaterialCommunityIcons name="shield" size={10} color={acChip.color} />
              <Text style={[styles.miniBadgeText, { color: acChip.color }]}>{totalAC}</Text>
            </View>
            {item.focus.max > 0 && (
              <View style={[styles.miniBadge, focusChip]}>
                <Ionicons name="flash" size={10} color={focusChip.color} />
                <Text style={[styles.miniBadgeText, { color: focusChip.color }]}>{item.focus.current}</Text>
              </View>
            )}
            <Text style={styles.typeLabel}>{item.type.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.hpCtrl}>
          <TouchableOpacity
            accessibilityLabel={`Aplicar 5 de dano em ${item.name}`}
            style={styles.hpStepBtn}
            onPress={() => applyHpDelta(-5)}
          >
            <Text style={[styles.hpStepText, { color: colors.error }]}>-5</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel={`Aplicar 1 de dano em ${item.name}`}
            style={styles.hpBtn}
            onPress={() => applyHpDelta(-1)}
          >
            <Ionicons name="remove" size={18} color={colors.error} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel={`Ajustar PV exato de ${item.name}`}
            style={styles.hpDisplay}
            onPress={() => setHpEditorOpen((prev) => !prev)}
          >
            <Text style={[styles.hpVal, item.hp.current <= 0 && { color: colors.error }]}>
              {item.hp.current}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel={`Curar 1 PV em ${item.name}`}
            style={styles.hpBtn}
            onPress={() => applyHpDelta(1)}
          >
            <Ionicons name="add" size={18} color={colors.success} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel={`Curar 5 PV em ${item.name}`}
            style={styles.hpStepBtn}
            onPress={() => applyHpDelta(5)}
          >
            <Text style={[styles.hpStepText, { color: colors.success }]}>+5</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {hpEditorOpen && (
        <View style={[styles.hpQuickBar, { borderTopColor: colors.border, backgroundColor: colors.inputBg }]}>
          <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: "700" }}>PV:</Text>
          <TextInput
            accessibilityLabel="Quantidade de dano ou cura"
            style={[styles.hpDeltaInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            keyboardType="numeric"
            value={hpDelta}
            onChangeText={setHpDelta}
            selectTextOnFocus
          />
          <TouchableOpacity
            style={[styles.hpQuickBtn, { backgroundColor: colors.error }]}
            onPress={() => {
              const amount = Math.max(0, parseInt(hpDelta, 10) || 0);
              if (amount > 0) applyHpDelta(-amount);
              setHpEditorOpen(false);
            }}
          >
            <Text style={{ color: colors.onError, fontWeight: "700", fontSize: 12 }}>Dano</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.hpQuickBtn, { backgroundColor: colors.success }]}
            onPress={() => {
              const amount = Math.max(0, parseInt(hpDelta, 10) || 0);
              if (amount > 0) applyHpDelta(amount);
              setHpEditorOpen(false);
            }}
          >
            <Text style={{ color: colors.onSuccess, fontWeight: "700", fontSize: 12 }}>Cura</Text>
          </TouchableOpacity>
        </View>
      )}

      {expanded && (
        <View style={styles.detailsBody}>
          <View style={styles.actionTrackerRow}>
            <TouchableOpacity
              style={[styles.miniActionBtn, actionTiles.standard]}
              onPress={() => toggleAction("standard")}
            >
              <Text style={[styles.miniActionText, { color: actionTiles.standard.color }]}>P</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.miniActionBtn, actionTiles.bonus]}
              onPress={() => toggleAction("bonus")}
            >
              <Text style={[styles.miniActionText, { color: actionTiles.bonus.color }]}>B</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.miniActionBtn, actionTiles.reaction]}
              onPress={() => toggleAction("reaction")}
            >
              <Text style={[styles.miniActionText, { color: actionTiles.reaction.color }]}>R</Text>
            </TouchableOpacity>
            
            {(item.legendaryActionsMax ?? 0) > 0 && (
              <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.chipFill, borderWidth: 1, borderColor: colors.gmAccent }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.gmAccent }}>
                  Lendárias: {item.legendaryActionsRemaining ?? 0}/{item.legendaryActionsMax}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.resetTurnBtn}
              onPress={() => {
                updateCombatant(item.id, "turnActions", { standard: true, bonus: true, reaction: true });
                if ((item.legendaryActionsMax ?? 0) > 0) {
                  updateCombatant(item.id, "legendaryActionsRemaining", item.legendaryActionsMax);
                }
              }}
            >
              <Ionicons name="refresh" size={14} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {item.stances && item.stances.length > 0 && (
            <View style={styles.detailSection}>
              <Text style={styles.sectionHeader}>Posturas</Text>
              <View style={styles.chipGrid}>
                <TouchableOpacity
                  onPress={() => handleStanceChange(null)}
                  style={[styles.chip, !item.activeStanceId && styles.activeChip]}
                >
                  <Text style={[styles.chipText, !item.activeStanceId && styles.activeChipText]}>Neutra</Text>
                </TouchableOpacity>
                {item.stances.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => handleStanceChange(s.id)}
                    // Postura não utilizável neste turno: estado desabilitado declarado
                    // (fill, filete e tinta), nunca opacity.
                    style={[
                      styles.chip,
                      item.activeStanceId === s.id && styles.activeChip,
                      !actions.bonus && item.activeStanceId !== s.id && styles.disabledChip,
                    ]}
                  >
                    <Text style={[styles.chipText, item.activeStanceId === s.id && styles.activeChipText]}>
                      {s.name} ({(s.acBonus ?? 0) >= 0 ? `+${s.acBonus ?? 0}` : s.acBonus})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {item.skills && item.skills.length > 0 && (
            <View style={styles.detailSection}>
              <Text style={styles.sectionHeader}>Habilidades</Text>
              {item.skills.map((skill) => {
                const isLegendary = skill.actionType === "Ação Lendária";
                const actionKey = isLegendary ? null : getActionKey(skill.actionType);
                const hasAction = isLegendary
                  ? (item.legendaryActionsRemaining ?? 0) >= (skill.legendaryCost ?? 1)
                  : !actionKey || actions[actionKey];
                const canUse = item.focus.current >= skill.cost && hasAction;
                return (
                  <TouchableOpacity
                    key={skill.id}
                    style={[styles.skillRow, !canUse && styles.skillRowDisabled]}
                    onPress={() => handleUseSkill(skill)}
                    disabled={!canUse}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.skillName}>
                        {skill.name}{isLegendary ? " (Lendária)" : skill.isBuff ? " (Buff)" : ""}
                      </Text>
                      <Text style={styles.skillDesc} numberOfLines={1}>
                        {skill.buffEffect ? `${skill.buffEffect} · ` : ""}{skill.description}
                      </Text>
                    </View>
                    <View style={styles.skillCostBadge}>
                      <Text style={styles.skillCostText}>{skill.cost}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <View style={styles.footerActions}>
            <TouchableOpacity onPress={() => removeCombatant(item.id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={16} color={colors.error} />
              <Text style={styles.deleteText}>Remover</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <ImageLightboxModal
        visible={imageOpen}
        source={imageSource}
        title={item.name}
        colors={colors}
        onClose={() => setImageOpen(false)}
      />
    </Animated.View>
  );
};

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    cardContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      elevation: 2,
    },
    playerCard: { borderLeftWidth: 4, borderLeftColor: colors.success },
    npcCard: { borderLeftWidth: 4, borderLeftColor: colors.error },
    mainRow: { flexDirection: "row", alignItems: "center", padding: 8 },
    initBox: {
      width: 44,
      height: 44,
      borderRadius: 8,
      backgroundColor: colors.inputBg,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    initInput: { fontSize: 18, fontWeight: "900", color: colors.text, textAlign: "center", padding: 0 },
    // initBox tem fill neutro: a tinta do corpo é a única AA sobre inputBg.
    tinyLabel: { fontSize: 8, fontWeight: "bold", color: colors.text, marginTop: -2 },
    infoCol: { flex: 1, marginLeft: 12, gap: 2 },
    name: { fontSize: 15, fontWeight: "bold", color: colors.text },
    badgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    miniBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, gap: 2, borderWidth: 1, borderStyle: "solid" },
    miniBadgeText: { fontSize: 11, fontWeight: "bold" },
    hpStepBtn: { paddingHorizontal: 5, paddingVertical: 4 },
    hpStepText: { fontSize: 12, fontWeight: "800" },
    hpQuickBar: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1 },
    hpDeltaInput: { width: 56, borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, textAlign: "center", fontWeight: "700", fontSize: 13 },
    hpQuickBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
    typeLabel: { fontSize: 9, color: colors.textSecondary, fontWeight: "900", marginLeft: 4 },
    hpCtrl: { flexDirection: "row", alignItems: "center", backgroundColor: colors.inputBg, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
    hpBtn: { padding: 8 },
    hpDisplay: { minWidth: 32, alignItems: "center" },
    hpVal: { fontSize: 16, fontWeight: "900", color: colors.text },
    detailsBody: { padding: 12, backgroundColor: colors.inputBg, borderTopWidth: 1, borderTopColor: colors.border },
    actionTrackerRow: { flexDirection: "row", gap: 8, marginBottom: 12, alignItems: "center" },
    miniActionBtn: { width: 32, height: 28, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    miniActionText: { fontSize: 12, fontWeight: "bold", color: colors.text },
    resetTurnBtn: { marginLeft: "auto", padding: 6, backgroundColor: colors.inputBg, borderRadius: 6, borderWidth: 1, borderColor: colors.border },
    detailSection: { marginBottom: 12 },
    // detailsBody é inputBg: título e rótulos usam a tinta do corpo.
    sectionHeader: { fontSize: 10, fontWeight: "bold", color: colors.text, textTransform: "uppercase", marginBottom: 6, letterSpacing: 0.5 },
    chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border },
    activeChip: { borderColor: colors.gmAccent },
    // Desabilitado no kit: fill e filete neutros, tinta do corpo (text). Sem alpha.
    disabledChip: { backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderStyle: "solid" },
    chipText: { fontSize: 11, fontWeight: "bold", color: colors.text },
    activeChipText: { color: colors.gmAccent },
    skillRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, padding: 8, borderRadius: 8, marginBottom: 4, borderWidth: 1, borderColor: colors.border },
    skillRowDisabled: { backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderStyle: "solid" },
    skillName: { fontSize: 13, fontWeight: "bold", color: colors.text },
    skillDesc: { fontSize: 11, color: colors.textSecondary },
    skillCostBadge: { marginLeft: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: colors.inputBg, minWidth: 24, alignItems: "center" },
    skillCostText: { fontSize: 12, fontWeight: "bold", color: colors.text },
    footerActions: { marginTop: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
    deleteBtn: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end" },
    deleteText: { fontSize: 12, fontWeight: "bold", color: colors.error }
  });
