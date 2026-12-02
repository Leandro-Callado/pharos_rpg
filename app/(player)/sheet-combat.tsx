import React, { useMemo } from "react";
import { ConditionPanel } from "@/components/rpg/ConditionPanel";
import { actionBlockReason, availableTurnActions } from "@/utils/encumbranceRules";
import { effectiveStats } from "@/utils/exhaustionRules";
import { RangedAttackCard } from "@/components/rpg/RangedAttackCard";
import {
  getWeaponAmmo,
  skillUsesAmmo,
  maneuverUsesAmmo,
} from "@/utils/supplyRules";
import { getActionKey } from "@/utils/rpgUtils";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Contextos
import { useAlert } from "@/context/AlertContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext";
import { chipFor, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import type { Skill, Stance, StanceManeuverConfig } from "@/types/rpg";
import {
  buildStanceAttackPreset,
  canUseStanceManeuver,
  maneuverActionKey,
} from "@/utils/stanceManeuver";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { ActionTracker } from "@/components/rpg/ActionTracker";
import { CombatHud } from "@/components/rpg/CombatHud";
import { SkillCard } from "@/components/rpg/SkillCard";
import { StanceSelector } from "@/components/rpg/StanceSelector";

export default function CombatScreen() {
  const router = useRouter();
  const {
    character,
    setStanceIndex,
    updateStat,
    toggleAction,
    endTurn,
    spendRangedAmmo,
    getLoadMetrics,
  } = useCharacter();
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const load = getLoadMetrics();
  // Sobrecarga tira Ação Bônus e Reação; Exaustão 6 (desmaio) tira todas.
  const turnActions = availableTurnActions(
    character.turnActions || { standard: true, bonus: true, reaction: true },
    load.category,
    character.exhaustionLevel,
  );
  const blockReason = (action: "standard" | "bonus" | "reaction") =>
    actionBlockReason(action, load.category, character.exhaustionLevel);
  const stats = effectiveStats(character.stats, character.exhaustionLevel);
  const currentStanceIdx = character.currentStanceIndex ?? -1;
  const isNeutral = currentStanceIdx === -1;
  const activeStance = isNeutral ? null : character.stances[currentStanceIdx];

  // Cálculo de CA (Lógica mantida)
  const armorClassInfo = useMemo(() => {
    const armorDef = character.equipment.armor.defense || 0;
    const shieldDef = character.equipment.shield.defense || 0;
    const dexMod =
      Object.values(character.attributes).find(
        (attr) => attr.name === "Destreza",
      )?.modifier || 0;

    let baseAC = 0;
    if (armorDef === 0) baseAC = 10 + dexMod;
    else if (armorDef >= 16) baseAC = armorDef;
    else if (armorDef >= 13) baseAC = armorDef + Math.min(dexMod, 2);
    else baseAC = armorDef + dexMod;

    baseAC += shieldDef;
    let stanceMod = activeStance?.acBonus || 0;

    return { total: baseAC + stanceMod, stanceMod, base: baseAC };
  }, [character.equipment, character.attributes, activeStance]);

  const ammo = getWeaponAmmo(character.equipment.rangedWeapon);

  /** Gasta um disparo; avisa e devolve false se faltar munição. */
  const trySpendShot = () => {
    const shot = spendRangedAmmo(1);
    if (!shot.ok) showAlert("Sem Munição", `Falta na mochila: ${shot.missing}.`);
    return shot.ok;
  };

  const handleShoot = () => {
    if (!turnActions.standard) {
      showAlert("Sem Ação", blockReason("standard") ?? "Você já usou sua ação padrão.");
      return;
    }
    if (trySpendShot()) toggleAction("standard");
  };

  const handleUseSkill = (skill: Skill) => {
    const actionKey = getActionKey(skill.actionType);
    if (actionKey && !turnActions[actionKey]) {
      showAlert("Sem Ação", blockReason(actionKey) ?? "Essa ação já foi usada neste turno.");
      return;
    }
    if (skillUsesAmmo(skill) && !trySpendShot()) return;
    updateStat("focus", -(skill.cost || 0));
    if (actionKey) toggleAction(actionKey);
  };

  // Usar a manobra da postura: confere custo e ação, gasta munição se for um
  // disparo e desconta o Foco (updateStat recebe a variação, não o valor final).
  const handleUseManeuver = (stance: Stance, config: StanceManeuverConfig) => {
    const check = canUseStanceManeuver(
      config,
      character.stats.focus.current,
      turnActions,
    );
    if (!check.ok) {
      showAlert("Manobra Indisponível", check.reason || "Não é possível usar agora.");
      return;
    }
    if (maneuverUsesAmmo(stance, config) && !trySpendShot()) return;
    updateStat("focus", -config.focusCost);
    const actionKey = maneuverActionKey(config.actionType);
    if (actionKey && turnActions[actionKey]) {
      toggleAction(actionKey);
    }
    if (config.opensAttackModal) {
      const preset = buildStanceAttackPreset(
        {
          attributes: character.attributes,
          weapons: {
            melee: character.equipment.meleeWeapon,
            ranged: character.equipment.rangedWeapon,
          },
        },
        config,
      );
      showAlert(
        `Manobra: ${stance.name}`,
        `Foco -${config.focusCost}. Ataque: ${preset.bonus} (${preset.damage}).\n\n${stance.maneuver}`,
      );
    } else {
      showAlert(
        `Manobra: ${stance.name}`,
        `Foco -${config.focusCost}.\n\n${stance.maneuver}`,
      );
    }
  };

  const renderSkill = ({ item }: { item: Skill }) => (
    <SkillCard
      key={item.id}
      skill={item}
      onPress={handleUseSkill}
      character={character}
      showAlert={showAlert}
    />
  );

  const level1Skills = character.skills.filter((s) => (s.level || 1) === 1);
  const level2Skills = character.skills.filter((s) => s.level === 2);
  const showLevel2 = (character.level || 1) >= 2 && level2Skills.length > 0;
  const activeStanceId =
    currentStanceIdx !== -1 ? character.stances[currentStanceIdx]?.id : null;

  return (
    <View style={styles.container}>
      {/* HUD DE COMBATE */}
      <CombatHud
        health={stats.hp}
        focus={stats.focus}
        armorClass={armorClassInfo.total}
        stanceMod={armorClassInfo.stanceMod}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* SELETOR DE POSTURA */}
        <View style={styles.combatSection}>
          <StanceSelector
            stances={character.stances}
            activeStanceId={activeStanceId}
            turnActions={turnActions}
            currentFocus={character.stats.focus.current}
            onStanceChange={(index) => {
              if (index !== -1 && !turnActions.bonus) {
                showAlert("Sem Ação", blockReason("bonus") ?? "Mudar postura requer Ação Bônus");
                return;
              }

              if (index !== -1) {
                toggleAction("bonus");
              }
              setStanceIndex(index);
            }}
            onUseManeuver={handleUseManeuver}
          />
        </View>

        <View style={styles.combatSection}>
          <ConditionPanel exhaustionLevel={character.exhaustionLevel} load={load} />
        </View>

        {/* RASTREADOR DE AÇÕES */}
        <View style={styles.combatSection}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>
            Turno & Ações
          </Text>
          <ActionTracker
            turnActions={turnActions}
            onToggle={(type) => {
              const reason = blockReason(type);
              if (reason) showAlert("Ação Indisponível", reason);
              else toggleAction(type);
            }}
          />
          {ammo && (
            <RangedAttackCard
              weapon={character.equipment.rangedWeapon}
              ammo={ammo}
              backpack={character.backpack}
              canAct={turnActions.standard}
              onShoot={handleShoot}
            />
          )}
          <TouchableOpacity style={styles.endTurnBtn} onPress={endTurn}>
            <Text style={styles.endTurnText}>ENCERRAR TURNO ↻</Text>
          </TouchableOpacity>
          <View style={styles.quickNavRow}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.quickNavBtn}
              onPress={() => router.push("/(player)/grimoire")}
            >
              <Ionicons name="book-outline" size={18} color={colors.primary} />
              <Text style={styles.quickNavText}>Magias</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.quickNavBtn}
              onPress={() => router.push("/(player)/dices")}
            >
              <Ionicons name="dice-outline" size={18} color={colors.primary} />
              <Text style={styles.quickNavText}>Rolar dados</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* LISTA DE HABILIDADES */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Habilidades</Text>

          <Text style={styles.subHeader}>Nível 1</Text>
          <View style={styles.listContent}>
            {level1Skills.length > 0 ? (
              level1Skills.map((item) => (
                <React.Fragment key={item.id}>
                  {renderSkill({ item })}
                </React.Fragment>
              ))
            ) : (
              <Text style={styles.emptyText}>Nenhuma habilidade.</Text>
            )}
          </View>

          {showLevel2 && (
            <>
              <Text style={[styles.subHeader, { marginTop: 16 }]}>Nível 2</Text>
              <View style={styles.listContent}>
                {level2Skills.map((item) => (
                  <React.Fragment key={item.id}>
                    {renderSkill({ item })}
                  </React.Fragment>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// Styles reduzidos mantendo os específicos de layout
const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    // HUD
    combatHud: {
      backgroundColor: colors.surface,
      paddingVertical: 12,
      paddingHorizontal: 16,
      elevation: 4,
      marginBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    healthContainer: { flex: 1, marginRight: 16 },
    bottomRow: { width: "100%" },
    verticalSeparator: {
      width: 1,
      height: 40,
      backgroundColor: colors.border,
      marginRight: 16,
    },
    acContainer: { alignItems: "center", minWidth: 60 },
    resourceHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      marginBottom: 6,
    },
    labelGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
    hudLabel: { fontSize: 11, fontWeight: "bold", color: colors.textSecondary },
    resourceValue: { fontSize: 12, color: colors.textSecondary },
    resourceCurrent: { fontSize: 16, fontWeight: "900" },
    resourceMax: { fontSize: 12, fontWeight: "600", color: colors.textSecondary },
    acValueContainer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    acTotal: { fontSize: 28, fontWeight: "bold", color: colors.text },
    modBadge: {
      width: 18,
      height: 18,
      borderRadius: 9,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 1,
    },
    // Stance & Actions
    stanceSelectorContainer: { marginHorizontal: 16, marginBottom: 16 },
    sectionLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: "bold",
      textTransform: "uppercase",
      marginBottom: 8,
    },
    stanceToggleGroup: {
      flexDirection: "row",
      backgroundColor: colors.inputBg,
      borderRadius: 8,
      padding: 2,
      marginBottom: 8,
    },
    stanceBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: "center",
      borderRadius: 6,
    },
    stanceBtnText: { fontWeight: "600", color: colors.textSecondary },
    stanceBtnNeutralActive: { backgroundColor: colors.surface, elevation: 2 },
    stanceBtnTextActive: { color: colors.text },
    stanceCard: {
      borderRadius: 12,
      padding: 16,
      elevation: 2,
      minHeight: 120,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    stanceNeutralBg: {
      borderLeftWidth: 5,
      borderLeftColor: colors.textSecondary,
    },
    activeStanceName: {
      fontSize: 20,
      fontWeight: "bold",
      textAlign: "center",
      color: colors.text,
      marginBottom: 8,
    },
    divider: { height: 1, backgroundColor: colors.border, marginBottom: 12 },
    neutralText: {
      textAlign: "center",
      color: colors.textSecondary,
      fontStyle: "italic",
      marginTop: 10,
    },
    stanceDetails: { gap: 8 },
    combatSection: { marginHorizontal: 16, marginTop: 12, marginBottom: 20 },
    sectionTitle: { fontSize: 18, fontWeight: "bold", color: colors.text },
    actionsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 8,
      marginBottom: 12,
    },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 8,
      gap: 4,
      elevation: 2,
    },
    actionBtnText: {
      fontWeight: "bold",
      fontSize: 11,
      textTransform: "uppercase",
    },
    endTurnBtn: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
      borderStyle: "dashed",
    },
    endTurnText: {
      color: colors.primary,
      fontWeight: "bold",
      fontSize: 14,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    quickNavRow: {
      flexDirection: "row",
      gap: SPACE.sm,
      marginTop: SPACE.md,
    },
    quickNavBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingVertical: SPACE.md,
    },
    quickNavText: {
      color: colors.text,
      fontSize: TYPE.body,
      fontWeight: "600",
    },
    // Skill List
    section: { borderRadius: 12, marginBottom: 24, borderColor: colors.border },
    sectionHeader: {
      fontSize: 18,
      fontWeight: "bold",
      marginLeft: 16,
      marginBottom: 8,
      color: colors.text,
    },
    subHeader: {
      fontSize: 14,
      fontWeight: "bold",
      color: colors.primary,
      marginBottom: 8,
      marginLeft: 16,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    listContent: { paddingHorizontal: 16, paddingBottom: 20 },
    emptyText: { color: colors.textSecondary, fontStyle: "italic" },
    // Skill Card Local Styles
    skillCard: {
      backgroundColor: colors.surface,
      marginBottom: 10,
      borderRadius: 8,
      padding: 16,
      elevation: 1,
      borderWidth: 1,
      borderColor: colors.border,
    },
    skillHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    skillName: { fontSize: 16, fontWeight: "bold", color: colors.text },
    skillType: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    costBadge: {
      backgroundColor: colors.inputBg,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
    },
    costBadgeDisabled: {
      backgroundColor: colors.chipFill,
      borderWidth: 1,
      borderColor: colors.error,
    },
    costText: { fontSize: 12, fontWeight: "bold", color: colors.text },
    costTextDisabled: { color: chipFor(colors, "error").color },
    skillBody: {
      marginTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 8,
    },
    description: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
    // O botão da habilidade é renderizado por SkillCard; não há useButton aqui.
    // Info Row
    infoRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "flex-start",
    },
    infoLabel: { fontWeight: "bold", marginRight: 6, fontSize: 14 },
    infoText: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
      lineHeight: 20,
    },
  });
