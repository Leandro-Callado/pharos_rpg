import { useAlert } from "@/context/AlertContext";
import { actionBlockReason } from "@/utils/encumbranceRules";
import { maneuverUsesAmmo } from "@/utils/supplyRules";
import { useRangedAmmo } from "@/hooks/useRangedAmmo";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { chipWith, MOTION, type Palette } from "@/constants/design-tokens";
import { useWebSocket } from "@/context/WebSocketContext";
import { Combatant, ResolveActionPayload, Skill } from "@/types/rpg";
import { motionDuration, SPRING_MODAL, useIsReducedMotion } from "@/utils/motion";
import {
  buildStanceAttackPreset,
  canUseStanceManeuver,
  resolveStanceManeuver,
} from "@/utils/stanceManeuver";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AttackModal } from "../modals/AttackModal";

interface Props {
  combatant: Combatant;
}

const ReactionOverlayComponent = ({ combatant }: Props) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  // Skill de reação entra como chip: fill neutro opaco, filete e tinta do acento.
  const skillChip = chipWith(colors, colors.secondary);
  const { showAlert } = useAlert();
  const { sendMessage } = useWebSocket();
  const { updateCombatant, combatants } = useCampaign(); // Necessário para alvos do ataque

  const [attackModalOpen, setAttackModalOpen] = useState(false);
  const [pendingManeuver, setPendingManeuver] = useState<{
    name: string;
    focusCost: number;
    bonus: string;
    damage: string;
    usesAmmo: boolean;
  } | null>(null);
  const { ammoInfo, spendShots } = useRangedAmmo(combatant);
  const isReducedMotion = useIsReducedMotion();
  // Sobrecarga e desmaio (Exaustão 6) tiram a Reação.
  const hasReaction =
    !!combatant.turnActions?.reaction &&
    !actionBlockReason("reaction", combatant.encumbrance ?? "light", combatant.exhaustionLevel);
  const translateY = useSharedValue(isReducedMotion ? 0 : 28);

  useEffect(() => {
    if (!hasReaction) return;
    const duration = motionDuration(MOTION.modal, isReducedMotion);
    if (duration === 0) {
      translateY.value = 0;
      return;
    }
    translateY.value = 28;
    translateY.value = withTiming(0, { ...SPRING_MODAL, duration });
  }, [hasReaction, isReducedMotion, translateY]);

  const entranceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Filtra Skills de Reação
  const reactionSkills = useMemo(() => {
    if (!combatant.skills) return [];
    return combatant.skills.filter((s) => {
      const type = (s.actionType || "").toLowerCase();
      return (
        type.includes("reação") ||
        type.includes("reacao") ||
        type.includes("reaction")
      );
    });
  }, [combatant.skills]);

  const reactionStanceManeuver = useMemo(() => {
    const activeStance = combatant.stances?.find(
      (s) => s.id === combatant.activeStanceId,
    );
    if (!activeStance) return null;
    const config = resolveStanceManeuver(activeStance);
    if (!config.activatable || config.actionType !== "Reação") return null;
    return { stance: activeStance, config };
  }, [combatant.stances, combatant.activeStanceId]);

  // Se já gastou a reação, não mostra nada
  if (!hasReaction) return null;

  // --- HANDLERS ---

  // 1. Ataque de Oportunidade ou Manobra Ofensiva de Reação
  const handleOpportunityAttack = (
    targetIds: string[],
    hitTotal: number,
    damageTotal: number,
    isCrit: boolean,
  ) => {
    // Reação é sempre alvo único — pega o primeiro
    const targetId = targetIds[0];
    if (!targetId) return;

    // Valida alvo
    const target = combatants.find((c) => c.id === targetId);
    if (!target) return;

    // Lógica de Acerto
    const isHit = isCrit || hitTotal >= target.armorClass;
    const finalDamage = isHit ? damageTotal : 0;
    const baseName = pendingManeuver?.name ?? "Ataque de Oportunidade";
    const focusCost = pendingManeuver?.focusCost ?? 0;

    const actionName = isCrit
      ? `${baseName} (Crítico!)`
      : isHit
        ? baseName
        : `${baseName} (Errou)`;

    // A munição só sai da mochila quando o servidor confirmar a reação.
    if (pendingManeuver?.usesAmmo) {
      const shot = spendShots(1, actionName);
      if (!shot.ok) {
        setPendingManeuver(null);
        showAlert("Sem Munição", `Falta na mochila: ${shot.missing}.`);
        return;
      }
    }

    const payload: ResolveActionPayload = {
      attackerId: combatant.id,
      targetId: targetId,
      actionName,

      // O PULO DO GATO: CostType reaction
      costType: "reaction",
      focusCost,
      damageAmount: finalDamage,
      healingAmount: 0,
    };

    sendMessage("RESOLVE_ACTION", payload);
    if (focusCost > 0) {
      updateCombatant(combatant.id, "focus", {
        ...combatant.focus,
        current: Math.max(0, combatant.focus.current - focusCost),
      });
    }
    setPendingManeuver(null);
    consumeReaction();

    showAlert(isHit ? "Sucesso" : "Errou", `Reação enviada!`);
  };

  const handleUseReactionStanceManeuver = () => {
    if (!reactionStanceManeuver) return;
    const { stance, config } = reactionStanceManeuver;
    const check = canUseStanceManeuver(
      config,
      combatant.focus.current,
      combatant.turnActions,
    );
    if (!check.ok) {
      showAlert("Reação Indisponível", check.reason || "Não é possível usar agora.");
      return;
    }

    if (config.opensAttackModal) {
      const preset = buildStanceAttackPreset(combatant, config);
      setPendingManeuver({
        name: `Manobra: ${stance.name}`,
        focusCost: config.focusCost,
        bonus: preset.bonus,
        damage: preset.damage,
        usesAmmo: maneuverUsesAmmo(stance, config),
      });
      setAttackModalOpen(true);
      return;
    }

    const payload: ResolveActionPayload = {
      attackerId: combatant.id,
      targetId: null,
      actionName: `Manobra: ${stance.name}`,
      costType: "reaction",
      focusCost: config.focusCost,
      damageAmount: 0,
      healingAmount: 0,
    };
    sendMessage("RESOLVE_ACTION", payload);
    updateCombatant(combatant.id, "focus", {
      ...combatant.focus,
      current: Math.max(0, combatant.focus.current - config.focusCost),
    });
    consumeReaction();
    showAlert("Manobra de Reação", `${stance.name}: ${stance.maneuver}`);
  };

  // 2. Uso de Skill Defensiva (ex: Bastião Imóvel)
  const handleUseReactionSkill = (skill: Skill) => {
    if (combatant.focus.current < skill.cost) {
      showAlert("Sem Foco", "Foco insuficiente para esta reação.");
      return;
    }

    // Payload Genérico para Skill
    const payload: ResolveActionPayload = {
      attackerId: combatant.id,
      targetId: null, // Geralmente self ou target do agressor (complexo de pegar auto, melhor deixar genérico)
      actionName: skill.name, // Ex: "Bastião Imóvel"
      costType: "reaction",
      focusCost: skill.cost,
      damageAmount: 0,
      healingAmount: 0,
    };

    sendMessage("RESOLVE_ACTION", payload);

    // Atualiza Foco Local
    updateCombatant(
      combatant.id,
      "focus",
      combatant.focus.current - skill.cost,
    );
    consumeReaction();

    showAlert("Reação", `${skill.name} ativado!`);
  };

  const consumeReaction = () => {
    const newActions = { ...combatant.turnActions, reaction: false };
    updateCombatant(combatant.id, "turnActions", newActions);

    // Avisa server que gastou a reação (opcional se o RESOLVE_ACTION já fizer isso)
    sendMessage("PLAYER_ACTION", {
      character_id: combatant.id,
      action_type: "SPEND_ACTION",
      payload: { action_key: "reaction", value: false },
    });
  };

  return (
    <Animated.View style={[styles.container, entranceStyle]}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="flash-alert" size={16} color={colors.onAccentFill} />
        <Text style={styles.headerText}>REAÇÕES DISPONÍVEIS</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* BOTÃO 1: ATAQUE DE OPORTUNIDADE (Sempre visível) */}
        <TouchableOpacity
          style={styles.reactionBtn}
          onPress={() => {
            setPendingManeuver(null);
            setAttackModalOpen(true);
          }}
        >
          <MaterialCommunityIcons name="sword-cross" size={20} color={colors.text} />
          <View>
            <Text style={styles.btnTitle}>Ataque Oportunidade</Text>
            <Text style={styles.btnSub}>Corpo-a-corpo</Text>
          </View>
        </TouchableOpacity>

        {/* BOTÃO MANOBRA DE POSTURA (REAÇÃO) */}
        {reactionStanceManeuver && (
          <TouchableOpacity
            style={[styles.reactionBtn, skillChip]}
            onPress={handleUseReactionStanceManeuver}
          >
            <MaterialCommunityIcons
              name={reactionStanceManeuver.config.opensAttackModal ? "sword-cross" : "flash"}
              size={20}
              color={skillChip.color}
            />
            <View>
              <Text style={styles.btnTitle}>
                Manobra: {reactionStanceManeuver.stance.name}
              </Text>
              <Text style={styles.btnSub}>
                {reactionStanceManeuver.config.focusCost} Foco
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* BOTÃO 2+: SKILLS FILTRADAS */}
        {reactionSkills.map((skill) => (
          <TouchableOpacity
            key={skill.id}
            style={[styles.reactionBtn, skillChip]}
            onPress={() => handleUseReactionSkill(skill)}
          >
            <MaterialCommunityIcons name="shield-star" size={20} color={skillChip.color} />
            <View>
              <Text style={styles.btnTitle}>{skill.name}</Text>
              <Text style={styles.btnSub}>{skill.cost} Foco</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Modal de Ataque (Reutilizado) */}
      <AttackModal
        visible={attackModalOpen}
        onClose={() => {
          setPendingManeuver(null);
          setAttackModalOpen(false);
        }}
        attacker={combatant}
        potentialTargets={combatants} // O usuário escolhe em quem vai dar o ataque de oportunidade
        onConfirmAttack={handleOpportunityAttack}
        isGm={false}
        initialBonus={pendingManeuver?.bonus}
        initialDamage={pendingManeuver?.damage}
        meleeOnly // Ataque de oportunidade é sempre corpo a corpo.
        presetUsesAmmo={pendingManeuver?.usesAmmo}
        ammoInfo={ammoInfo}
      />
    </Animated.View>
  );
};

export const ReactionOverlay = React.memo(
  ReactionOverlayComponent,
  (prev, next) => {
    return (
      prev.combatant.id === next.combatant.id &&
      prev.combatant.turnActions?.reaction ===
        next.combatant.turnActions?.reaction &&
      prev.combatant.focus?.current === next.combatant.focus?.current &&
      prev.combatant.activeStanceId === next.combatant.activeStanceId &&
      (prev.combatant.skills?.length ?? 0) ===
        (next.combatant.skills?.length ?? 0)
    );
  },
);

export default ReactionOverlay;

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      // Banda estrutural do kit (accentFill), nunca roxo Material hardcode.
      backgroundColor: colors.accentFill,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      elevation: 10,
      paddingBottom: 20, // Área segura inferior
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 8,
      gap: 6,
    },
    headerText: {
      color: colors.onAccentFill,
      fontWeight: "bold",
      fontSize: 12,
      letterSpacing: 1,
    },
    scrollContent: {
      padding: 12,
      gap: 12,
    },
    reactionBtn: {
      flexDirection: "row",
      backgroundColor: colors.chipFill,
      padding: 10,
      borderRadius: 8,
      alignItems: "center",
      gap: 10,
      minWidth: 160,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.chipBorder,
    },
    btnTitle: {
      color: colors.text,
      fontWeight: "bold",
      fontSize: 13,
    },
    btnSub: {
      color: colors.textSecondary,
      fontSize: 10,
    },
  });
