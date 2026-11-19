import { MOTION } from "@/constants/design-tokens";
import { Combatant } from "@/types/rpg";
import { resolveCombatantImage } from "@/utils/combatantImage";
import { motionDuration, SPRING_PRESS, useIsReducedMotion } from "@/utils/motion";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { ConditionBar } from "../rpg/ConditionBadges";
import { AvatarPortrait } from "../ui/AvatarPortrait";
import { ImageLightboxModal } from "../ui/ImageLightboxModal";

interface GMCombatantCardProps {
  item: Combatant;
  isActive: boolean;
  colors: any;
  onUpdate: (id: string, type: "hp" | "focus", value: number) => void;
  onRemove: (id: string) => void;
  onManageConditions?: (item: Combatant) => void;
  onAdvancePhase?: (id: string) => void;
}

const GMCombatantCardComponent = ({
  item,
  isActive,
  colors,
  onUpdate,
  onRemove,
  onManageConditions,
  onAdvancePhase,
}: GMCombatantCardProps) => {
  const isPlayer = item.type === "player";
  const [imageOpen, setImageOpen] = useState(false);
  const imageSource = resolveCombatantImage(item);
  const isReducedMotion = useIsReducedMotion();
  const pulseScale = useSharedValue(1);
  const prevActiveRef = useRef(false);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isActive && !prevActiveRef.current) {
      const duration = motionDuration(MOTION.press, isReducedMotion);
      if (duration > 0) {
        pulseScale.value = withSequence(
          withTiming(1.02, { duration }),
          withTiming(1, SPRING_PRESS),
        );
      }
    }
    prevActiveRef.current = isActive;
  }, [isActive, isReducedMotion, pulseScale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const debouncedUpdate = useCallback(
    (id: string, type: "hp" | "focus", val: number) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        onUpdate(id, type, val);
      }, 300);
    },
    [onUpdate],
  );

  return (
    <Animated.View
      layout={isReducedMotion ? undefined : LinearTransition.duration(MOTION.modal)}
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        isActive && { borderColor: colors.gmAccent, borderWidth: 2 },
        cardAnimStyle,
      ]}
    >
      <View style={styles.cardHeader}>
        {/* --- NOVO BLOCO DE AVATAR + INIT --- */}
        <View style={styles.avatarWrapper}>
          {/* Avatar Componentizado! */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={imageSource ? `Ampliar imagem de ${item.name}` : undefined}
            disabled={!imageSource}
            onPress={() => setImageOpen(true)}
          >
            <AvatarPortrait
              imageUrl={item.image}
              imageSource={imageSource}
              size={48}
              name={item.name}
              fallbackBgColor={isActive ? colors.gmFill : colors.inputBg}
              fallbackTextColor={isActive ? colors.onGmFill : colors.text}
            />
          </TouchableOpacity>
          <ImageLightboxModal
            visible={imageOpen}
            source={imageSource}
            title={item.name}
            colors={colors}
            onClose={() => setImageOpen(false)}
          />

          {/* Badge de Iniciativa (Sobreposta) */}
          <View
            style={[
              styles.initBadge,
              { backgroundColor: colors.surface, borderColor: colors.border },
              isActive && { borderColor: colors.gmAccent }, // Se for o turno dele, a borda do badge também acende
            ]}
          >
            <Text style={[styles.initValue, { color: colors.text }]}>
              {Math.floor(item.initiative || 0)}
            </Text>
          </View>
        </View>

        {/* --- INFORMAÇÕES CENTRAIS --- */}
        <View style={styles.infoCenter}>
          <Text
            style={[
              styles.name,
              { color: colors.text },
              isActive && { color: colors.gmAccent },
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text style={[styles.typeLabel, { color: colors.textSecondary }]}>
            {isPlayer ? "JOGADOR" : item.type === "pet" ? "PET (ALIADO)" : "NPC"} • CA {item.armorClass}
          </Text>
          {item.activeStanceId && (
            <Text
              style={{
                fontSize: 10,
                color: colors.gmAccent, // destaque do mestre, não o primary do jogador
                marginTop: 2,
                fontWeight: "bold",
              }}
            >
              {item.stances?.find((s) => s.id === item.activeStanceId)?.name ||
                "Ativa"}
            </Text>
          )}
          {item.conditions && item.conditions.length > 0 && (
            <View style={{ marginTop: 4 }}>
              <ConditionBar conditions={item.conditions} size="small" />
            </View>
          )}
        </View>

        <View style={styles.actionButtons}>
          {item.phases && item.currentPhaseIndex !== undefined && item.currentPhaseIndex < item.phases.length && onAdvancePhase && (
            <TouchableOpacity
              onPress={() => onAdvancePhase(item.id)}
              style={styles.actionBtn}
            >
              <MaterialCommunityIcons name="chevron-double-up" size={24} color={colors.gmAccent} />
            </TouchableOpacity>
          )}

          {onManageConditions && (
            <TouchableOpacity
              onPress={() => onManageConditions(item)}
              style={styles.actionBtn}
            >
              <MaterialCommunityIcons name="shield-alert" size={20} color={colors.warning} />
            </TouchableOpacity>
          )}

          {/* Botão Remover */}
          <TouchableOpacity
            onPress={() => onRemove(item.id)}
            style={styles.actionBtn}
          >
            <Ionicons name="trash-outline" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* --- CONTROLES DE HP E FOCO --- */}
      <View style={[styles.statsRow, { borderColor: colors.border }]}>
        {/* HP Control */}
        <View style={styles.statControl}>
          <TouchableOpacity
            onPress={() => debouncedUpdate(item.id, "hp", item.hp.current - 1)}
          >
            <Ionicons name="remove-circle" size={32} color={colors.error} />
          </TouchableOpacity>
          <View style={styles.statValueBox}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {item.hp.current}/{item.hp.max}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              PV
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => debouncedUpdate(item.id, "hp", item.hp.current + 1)}
          >
            <Ionicons name="add-circle" size={32} color={colors.success} />
          </TouchableOpacity>
        </View>

        <View
          style={[styles.verticalDivider, { backgroundColor: colors.border }]}
        />

        {/* Focus Control */}
        <View style={styles.statControl}>
          <TouchableOpacity
            onPress={() =>
              debouncedUpdate(
                item.id,
                "focus",
                Math.max(0, item.focus.current - 1),
              )
            }
          >
            <Ionicons
              name="remove-circle-outline"
              size={32}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
          <View style={styles.statValueBoxFocus}>
            <Text style={[styles.statValue, { color: colors.focus }]}>
              {item.focus.current}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              FOCO
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              debouncedUpdate(
                item.id,
                "focus",
                Math.min(item.focus.max, item.focus.current + 1),
              )
            }
          >
            <Ionicons
              name="add-circle-outline"
              size={32}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

export const GMCombatantCard = React.memo(
  GMCombatantCardComponent,
  (prev, next) => {
    return (
      prev.item === next.item &&
      prev.isActive === next.isActive &&
      prev.colors === next.colors &&
      prev.onUpdate === next.onUpdate &&
      prev.onRemove === next.onRemove &&
      prev.onAdvancePhase === next.onAdvancePhase &&
      prev.onManageConditions === next.onManageConditions
    );
  },
);

export default GMCombatantCard;

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },

  // Avatar Styles
  avatarWrapper: {
    position: "relative",
    marginRight: 12, // Aumentei um tiquinho o respiro do avatar para o nome
  },
  initBadge: {
    position: "absolute",
    bottom: -6,
    right: -6,
    width: 22, // Deixei ligeiramente maior para acomodar números como "20"
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    elevation: 2,
  },
  initValue: { fontSize: 10, fontWeight: "900" },

  infoCenter: { flex: 1, paddingHorizontal: 4 },
  name: { fontSize: 16, fontWeight: "bold" },
  typeLabel: { fontSize: 11, fontWeight: "bold", marginTop: 2 },

  actionButtons: { flexDirection: "row", alignItems: "center" },
  actionBtn: { padding: 8 },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    paddingTop: 12,
  },
  statControl: { flexDirection: "row", alignItems: "center", gap: 6 },
  statValueBox: { alignItems: "center", minWidth: 60 },
  statValueBoxFocus: { alignItems: "center", minWidth: 50 },
  statValue: { fontSize: 16, fontWeight: "bold" },
  statLabel: { fontSize: 10, fontWeight: "bold" },

  verticalDivider: { width: 1, height: "80%" },
});
