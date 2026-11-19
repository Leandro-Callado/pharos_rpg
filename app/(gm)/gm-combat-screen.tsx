import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

// Contextos
import { gmButton, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import type { CampaignSummary } from "@/services/campaignApi";
import { Combatant } from "@/types/rpg";
import { useRouter } from "expo-router";

// Componentes
import { CombatLog } from "@/components/gm/CombatLog";
import { GMCombatantCard } from "@/components/gm/GMCombatantCard";
import { ConditionManagerModal } from "@/components/modals/ConditionManagerModal";
import { ActiveTurnInterface } from "@/components/session/ActiveTurnInterface";
import { CampaignCombatGate } from "@/components/session/CampaignCombatGate";

export default function GMCombatScreen() {
  const {
    combatants,
    activeTurnId,
    logs,
    isOfflineMode,
    setOfflineMode,
    nextTurn,
    updateCombatant,
    removeCombatant,
    advancePhase,
    endCombat,
  } = useCampaign();
  const { colors } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;
  const styles = useMemo(() => getStyles(colors), [colors]);
  const { showAlert } = useAlert();

  const { isConnected, connectionError, sendMessage, connectToCampaign, disconnect } =
    useWebSocket();

  const [conditionModalOpen, setConditionModalOpen] = React.useState(false);
  const [showRoster, setShowRoster] = React.useState(false);
  const [selectedConditionCombatant, setSelectedConditionCombatant] = React.useState<Combatant | null>(null);

  const handleSelectCampaign = (campaign: CampaignSummary) => {
    connectToCampaign(campaign.id, "gm");
  };

  const handleNextTurn = () => {
    if (isOfflineMode) nextTurn();
    else sendMessage("END_TURN", { manual: true });
  };

  const handleUpdateStat = (
    id: string,
    type: "hp" | "focus",
    value: number,
  ) => {
    if (isOfflineMode) {
      const c = combatants.find((x) => x.id === id);
      if (c)
        updateCombatant(id, type === "hp" ? "hp" : "focus", {
          ...c[type],
          current: value,
        });
    } else {
      sendMessage("GM_UPDATE_COMBATANT", {
        combatantId: id,
        field: type === "hp" ? "hp_current" : "current_focus",
        value: value,
      });
    }
  };

  const handleRemoveCombatant = (id: string) => {
    showAlert("Remover", "Tem certeza?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () =>
          isOfflineMode
            ? removeCombatant(id)
            : sendMessage("GM_REMOVE_COMBATANT", { combatantId: id }),
      },
    ]);
  };

  const handleEndCombat = () => {
    showAlert(
      "Finalizar Combate",
      "Deseja encerrar o combate? Isso avisará todos os jogadores.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Finalizar",
          onPress: () => isOfflineMode ? endCombat() : sendMessage("END_COMBAT", { endCombat: true }),
          style: "default",
        },
      ],
    );
  };
  const activeCombatant = combatants.find((c) => c.id === activeTurnId);
  const handleAdvancePhase = (id: string) => {
    const actor = combatants.find((c) => c.id === id);
    if (!actor) return;
    showAlert("Avançar Fase", `Avançar ${actor.name}? A vida será restaurada e a postura ficará neutra.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Avançar", onPress: () => isOfflineMode ? advancePhase(id) :
        sendMessage("GM_ADVANCE_PHASE", { combatantId: id, expectedPhaseIndex: actor.currentPhaseIndex ?? 0 }) },
    ]);
  };
  const isNpcTurn = activeCombatant && activeCombatant.type === "npc";

  // 1. TELA DE CONEXÃO
  if (!isConnected && !isOfflineMode) {
    const offlineBtn = gmButton(colors, "ghost");
    return (
      <CampaignCombatGate
        role="gm"
        title="Painel de Turnos do Mestre"
        subtitle="Selecione uma campanha para controlar o combate ao vivo ou use o modo local."
        connectionError={connectionError}
        onSelectCampaign={handleSelectCampaign}
        onOpenCampaigns={() => router.push("/(gm)/campaigns")}
        extraAction={
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setOfflineMode(true)}
            style={[
              offlineBtn,
              {
                marginTop: SPACE.xs,
                padding: SPACE.md,
                borderRadius: RADIUS.md,
                alignItems: "center",
              },
            ]}
          >
            <Text style={{ color: offlineBtn.color, fontWeight: "700" }}>
              MODO OFFLINE (LOCAL)
            </Text>
          </TouchableOpacity>
        }
      />
    );
  }

  const rosterList = (
    <FlatList
      data={combatants}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: isDesktop ? SPACE.sm : 16, paddingBottom: isDesktop ? 24 : 100 }}
      renderItem={({ item }) => (
        <GMCombatantCard
          item={item}
          isActive={item.id === activeTurnId}
          colors={colors}
          onUpdate={handleUpdateStat}
          onRemove={handleRemoveCombatant}
          onAdvancePhase={handleAdvancePhase}
          onManageConditions={(c) => {
            setSelectedConditionCombatant(c);
            setConditionModalOpen(true);
          }}
        />
      )}
      ListEmptyComponent={
        <Text style={styles.empty}>Nenhum combatente.</Text>
      }
    />
  );

  const endCombatGhost = gmButton(colors, "ghost");

  // 2. TELA DE CONTROLE
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.gmHeader}>
        <View>
          <Text style={styles.turnLabel}>
            ATUAL: {activeCombatant?.name || "Ninguém"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {!isDesktop && isNpcTurn && (
            <TouchableOpacity onPress={() => setShowRoster((prev) => !prev)} style={styles.iconBtn}
              accessibilityLabel={showRoster ? "Controlar NPC" : "Gerenciar combatentes"}>
              <Ionicons name={showRoster ? "game-controller" : "list"} size={24} color={colors.gmAccent} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleNextTurn} style={styles.nextTurnBtn}>
            <Text style={styles.nextTurnText}>PRÓXIMO</Text>
            <Ionicons name="play-skip-forward" size={16} color={colors.onGmFill} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setOfflineMode(false);
              disconnect();
            }}
            style={styles.iconBtn}
          >
            <Ionicons name="close" size={24} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {isDesktop ? (
        <View style={styles.hudGrid}>
          {/* Coluna 1: Iniciativa */}
          <View style={[styles.hudPanel, styles.hudInitCol]}>
            <View style={styles.hudPanelHeader}>
              <Text style={styles.hudPanelTitle}>Iniciativa ({combatants.length})</Text>
              <TouchableOpacity
                onPress={handleEndCombat}
                style={[styles.endChipBtn, { backgroundColor: endCombatGhost.backgroundColor, borderColor: endCombatGhost.borderColor }]}
              >
                <Ionicons name="flag-outline" size={14} color={endCombatGhost.color} />
                <Text style={[styles.endChipText, { color: endCombatGhost.color }]}>Encerrar</Text>
              </TouchableOpacity>
            </View>
            {rosterList}
          </View>

          {/* Coluna 2: Turno Ativo */}
          <View style={[styles.hudPanel, styles.hudActiveCol]}>
            {activeCombatant ? (
              <>
                <View style={styles.hudPanelHeader}>
                  <Text style={styles.hudPanelTitle} numberOfLines={1}>
                    Controlando: {activeCombatant.name}
                  </Text>
                  {(activeCombatant.currentPhaseIndex ?? 0) < (activeCombatant.phases?.length ?? 0) && (
                    <TouchableOpacity onPress={() => handleAdvancePhase(activeCombatant.id)} style={styles.nextTurnBtn}>
                      <Text style={styles.nextTurnText}>AVANÇAR FASE</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <ActiveTurnInterface combatant={activeCombatant} isGm={true} />
              </>
            ) : (
              <View style={styles.hudEmptyBox}>
                <Text style={styles.empty}>Nenhum combatente ativo.</Text>
              </View>
            )}
          </View>

          {/* Coluna 3: Histórico da Sessão */}
          <View style={[styles.hudPanel, styles.hudLogCol]}>
            <View style={styles.hudPanelHeader}>
              <Text style={styles.hudPanelTitle}>Histórico da Sessão</Text>
            </View>
            <View style={{ flex: 1 }}>
              <CombatLog logs={logs} colors={colors} expanded />
            </View>
          </View>
        </View>
      ) : (
        <>
          <CombatLog logs={logs} colors={colors} />

          {isNpcTurn && !showRoster ? (
            // VEZ DO NPC (Controlador Ativo)
            <View
              style={{ flex: 1, borderTopWidth: 1, borderColor: colors.gmAccent }}
            >
              <View
                style={{
                  padding: 8,
                  backgroundColor: colors.chipFill,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.chipBorder,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: colors.chipText, fontWeight: "bold" }}>
                  🎮 CONTROLANDO: {activeCombatant.name}
                </Text>
                {(activeCombatant.currentPhaseIndex ?? 0) < (activeCombatant.phases?.length ?? 0) && (
                  <TouchableOpacity onPress={() => handleAdvancePhase(activeCombatant.id)} style={styles.nextTurnBtn}>
                    <Text style={styles.nextTurnText}>AVANÇAR FASE</Text>
                  </TouchableOpacity>
                )}
              </View>
              <ActiveTurnInterface combatant={activeCombatant} isGm={true} />
            </View>
          ) : (
            rosterList
          )}

          {(!isNpcTurn || showRoster) && (
            <TouchableOpacity
              onPress={handleEndCombat}
              style={styles.fab}
              activeOpacity={0.7}
            >
              <Ionicons name="flag" size={20} color={colors.onGmFill} />
            </TouchableOpacity>
          )}
        </>
      )}

      {/* Modal Gerenciar Condições */}
      {selectedConditionCombatant && (
        <ConditionManagerModal
          visible={conditionModalOpen}
          onClose={() => setConditionModalOpen(false)}
          combatant={selectedConditionCombatant}
        />
      )}
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    gmHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderColor: colors.border,
    },
    turnLabel: { fontSize: 16, fontWeight: "bold", color: colors.text },
    nextTurnBtn: {
      flexDirection: "row",
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 6,
      alignItems: "center",
      gap: 6,
    },
    nextTurnText: { color: colors.onGmFill, fontWeight: "bold", fontSize: 12 },
    iconBtn: { padding: 8 },
    fab: {
      position: "absolute",
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      elevation: 6,
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
    },
    empty: { textAlign: "center", marginTop: 50, color: colors.textSecondary },
    hudGrid: {
      flex: 1,
      flexDirection: "row",
      gap: SPACE.md,
      padding: SPACE.md,
    },
    hudPanel: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    hudInitCol: { flex: 0.26, minWidth: 230 },
    hudActiveCol: { flex: 0.46 },
    hudLogCol: { flex: 0.28, minWidth: 250 },
    hudPanelHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: SPACE.xs,
      paddingHorizontal: SPACE.sm,
      paddingVertical: SPACE.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    hudPanelTitle: {
      flex: 1,
      color: colors.text,
      fontSize: TYPE.body,
      fontWeight: "800",
    },
    endChipBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
    },
    endChipText: { fontSize: TYPE.label, fontWeight: "700" },
    hudEmptyBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: SPACE.lg },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.7)",
      justifyContent: "center",
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.surface,
      padding: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 16,
      textAlign: "center",
    },
    input: {
      backgroundColor: colors.inputBg,
      padding: 14,
      borderRadius: 8,
      marginBottom: 16,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      fontSize: 16,
    },
    connectBtn: {
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      padding: 16,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 8,
    },
    connectBtnText: { color: colors.onGmFill, fontWeight: "bold", fontSize: 16 },
    finishBtn: {
      backgroundColor: colors.success,
      padding: 8,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
  });
