import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { initiativeBonus } from "@/utils/featRules";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

// Contextos e Utilidades
import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import { generateSafeId } from "@/utils/stringUtils";
import { SavingThrowSubmission } from "@/types/rpg";

import { ActiveTurnInterface } from "@/components/session/ActiveTurnInterface";
import { CampaignCombatGate } from "@/components/session/CampaignCombatGate";
import { CombatNotification } from "@/components/session/CombatNotification";
import { DamageEdgeOverlay } from "@/components/session/DamageEdgeOverlay";
import { ReactionOverlay } from "@/components/session/ReactionOverlay";
import { SpectatorCard } from "@/components/session/SpectatorCard";
import { SavingThrowPromptModal } from "@/components/modals/SavingThrowPromptModal";
import { ScalePressable } from "@/components/ui/ScalePressable";
import type { CampaignSummary } from "@/services/campaignApi";
import { triggerHaptic, useIsReducedMotion } from "@/utils/motion";
import { shouldTriggerDamageFlash } from "@/utils/motionMath";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export default function SessionCombatScreen() {
  const { combatants, activeTurnId, logs, lastEvent } = useCampaign();
  const { character } = useCharacter();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const router = useRouter();
  const { showAlert } = useAlert();

  const {
    connectToCampaign,
    disconnect,
    isConnected,
    connectionError,
    savingThrowRequest,
    clearSavingThrowRequest,
    sendMessage,
  } = useWebSocket();

  // Estado local para o modal de Iniciativa (apenas quando entra)
  const [initValue, setInitValue] = useState("");
  const [petInitValue, setPetInitValue] = useState("");
  const [showInitModal, setShowInitModal] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [isPetRolling, setIsPetRolling] = useState(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [saveModalVisible, setSaveModalVisible] = useState(false);


  // Campanha escolhida enquanto o jogador informa a iniciativa
  const [pendingCampaignId, setPendingCampaignId] = useState<string | null>(null);

  const [notification, setNotification] = useState<{
    visible: boolean;
    type: "damage" | "heal" | "info"; // <--- Adicionado
    source: string;
    skill: string;
    value: number;
  }>({ visible: false, type: "damage", source: "", skill: "", value: 0 });
  const [damagePulseKey, setDamagePulseKey] = useState(0);

  // ID Seguro para comparação
  const mySafeId = generateSafeId(character.name);
  const myPetSafeId = character.pet
    ? generateSafeId(`${character.name}_pet_${character.pet.name}`)
    : null;

  // Verifica quem está agindo
  const currentActor = combatants.find((c) => c.id === activeTurnId);
  const isMyTurn = currentActor ? currentActor.id === mySafeId : false;
  const isPetTurn = currentActor && myPetSafeId
    ? currentActor.id === myPetSafeId
    : false;
  const isMyControl = isMyTurn || isPetTurn;

  const isReducedMotion = useIsReducedMotion();
  const turnBannerScale = useSharedValue(1);
  const prevMyControlRef = useRef(false);

  useEffect(() => {
    const activeNow = Boolean(isConnected && isMyControl);
    if (activeNow && !prevMyControlRef.current) {
      triggerHaptic("success");
      if (!isReducedMotion) {
        turnBannerScale.value = withSequence(
          withTiming(1.03, { duration: 140, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 180, easing: Easing.inOut(Easing.quad) }),
        );
      }
    }
    prevMyControlRef.current = activeNow;
  }, [isConnected, isMyControl, isReducedMotion, turnBannerScale]);

  const turnBannerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: turnBannerScale.value }],
  }));

  // Pega os dados sincronizados
  const myCombatantData = combatants.find((c) => c.id === mySafeId) || {
    ...character,
    id: mySafeId,
    // Garante que tenha os campos mínimos se não estiver sincronizado ainda
    hp: character.stats.hp,
    currentFocus: character.stats.focus.current,
    maxFocus: character.stats.focus.max,
    turnActions: { standard: true, bonus: true, reaction: true },
    armorClass: 10, // Valor padrão seguro
    baseArmorClass: 10,
    skills: [],
    spells: [],
  };

  // --- HANDLERS ---

  const handleSelectCampaign = (campaign: CampaignSummary) => {
    if (!character.sheetId) {
      showAlert(
        "Ficha não vinculada",
        "Vincule sua ficha na aba Campanhas antes de entrar no combate.",
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Ir para Campanhas", onPress: () => router.push("/(player)/my-campaigns") },
        ],
      );
      return;
    }

    const alreadyInCombat = combatants.find((c) => c.id === mySafeId);
    if (alreadyInCombat) {
      connectToCampaign(campaign.id, "player", alreadyInCombat.initiative);
      return;
    }

    setPendingCampaignId(campaign.id);
    setInitValue("");
    setShowInitModal(true);
  };

  const rollInitiative = () => {
    setIsRolling(true);
    setTimeout(() => {
      const d20 = Math.floor(Math.random() * 20) + 1;
      setInitValue(String(d20 + initiativeBonus(character)));
      setIsRolling(false);
    }, 500);
  };

  const rollPetInitiative = () => {
    setIsPetRolling(true);
    setTimeout(() => {
      const d20 = Math.floor(Math.random() * 20) + 1;
      const petDexMod = character.pet?.attributes?.["Destreza"]?.modifier || 0;
      setPetInitValue(String(d20 + petDexMod));
      setIsPetRolling(false);
    }, 500);
  };

  const confirmJoin = () => {
    const finalInit = parseInt(initValue);
    if (isNaN(finalInit)) {
      showAlert("Erro", "Iniciativa inválida.");
      return;
    }

    // Se tem pet, valida a iniciativa do pet
    let petInit: number | undefined;
    if (character.pet) {
      const parsedPetInit = parseInt(petInitValue);
      if (isNaN(parsedPetInit)) {
        showAlert("Erro", "Iniciativa do pet inválida.");
        return;
      }
      petInit = parsedPetInit;
    }

    if (pendingCampaignId) {
      connectToCampaign(pendingCampaignId, "player", finalInit, petInit);
      setShowInitModal(false);
      setPendingCampaignId(null);
    }
  };

  useEffect(() => {
    if (logs.length > 0) {
      const lastLog = logs[logs.length - 1];
      // Verifica a string exata que você colocou no Python
      if (lastLog.includes("O Mestre encerrou o combate")) {
        setShowVictoryModal(true);
      }
    }
  }, [logs]);

  useEffect(() => {
    if (!lastEvent) return;

    // Verifica se o alvo sou eu OU meu pet
    const isTargetMe = lastEvent.target_id === mySafeId;
    const isTargetMyPet = myPetSafeId && lastEvent.target_id === myPetSafeId;

    if (isTargetMe || isTargetMyPet) {
      // Se for Dano OU Cura
      if (lastEvent.type === "damage" || lastEvent.type === "heal") {
        setNotification({
          visible: true,
          type: lastEvent.type, // Passa "damage" ou "heal" direto do backend
          source: lastEvent.attacker_name || "Origem desconhecida",
          skill: `${isTargetMyPet ? "🐾 " : ""}${lastEvent.skill_name || "Ação"}`,
          value: lastEvent.value || 0,
        });
      }
    }

    if (shouldTriggerDamageFlash(lastEvent, mySafeId, myPetSafeId)) {
      setDamagePulseKey((prev) => prev + 1);
    }
  }, [lastEvent, mySafeId, myPetSafeId]); // Monitora ID do evento

  useEffect(() => {
    if (savingThrowRequest) {
      const isMe = savingThrowRequest.targetIds.includes(mySafeId);
      const isPet = myPetSafeId ? savingThrowRequest.targetIds.includes(myPetSafeId) : false;
      if (isMe || isPet) {
        setSaveModalVisible(true);
      }
    } else {
      setSaveModalVisible(false);
    }
  }, [savingThrowRequest, mySafeId, myPetSafeId]);

  const handleSubmitSavingThrow = (submission: SavingThrowSubmission) => {
    sendMessage("SUBMIT_SAVING_THROW", submission);
  };


  // --- TELA DE CONEXÃO ---
  if (!isConnected) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <CampaignCombatGate
          role="player"
          title="Combate ao Vivo"
          subtitle="Selecione sua campanha para entrar ou reconectar na sala de turnos."
          connectionError={connectionError}
          onSelectCampaign={handleSelectCampaign}
          onOpenCampaigns={() => router.push("/(player)/my-campaigns")}
        />

        {/* Modal de Iniciativa (Só aparece na primeira conexão) */}
        <Modal
          visible={showInitModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowInitModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Iniciativa</Text>

              <TouchableOpacity
                style={styles.rollBtn}
                onPress={rollInitiative}
                disabled={isRolling}
              >
                <MaterialCommunityIcons
                  name="dice-d20"
                  size={24}
                  color={colors.onPrimary}
                />
                <Text style={styles.rollBtnText}>
                  {isRolling ? "Rolando..." : "Rolar Dado"}
                </Text>
              </TouchableOpacity>

              <Text
                style={{
                  alignSelf: "center",
                  marginVertical: 10,
                  color: colors.textSecondary,
                }}
              >
                — OU —
              </Text>

              <Text style={styles.label}>Valor Final</Text>
              <TextInput
                style={[
                  styles.input,
                  { textAlign: "center", fontSize: 24, fontWeight: "bold" },
                ]}
                keyboardType="numeric"
                value={initValue}
                onChangeText={setInitValue}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
              />

              {/* Seção de Iniciativa do Pet */}
              {character.pet && (
                <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
                  <Text style={[styles.label, { marginBottom: 10 }]}>
                    🐾 INICIATIVA DO PET ({character.pet.name})
                  </Text>

                  <TouchableOpacity
                    style={styles.rollBtn}
                    onPress={rollPetInitiative}
                    disabled={isPetRolling}
                  >
                    <MaterialCommunityIcons
                      name="dice-d20"
                      size={20}
                      color={colors.onPrimary}
                    />
                    <Text style={styles.rollBtnText}>
                      {isPetRolling ? "Rolando..." : "Rolar para Pet"}
                    </Text>
                  </TouchableOpacity>

                  <TextInput
                    style={[
                      styles.input,
                      { textAlign: "center", fontSize: 20, fontWeight: "bold", marginTop: 8 },
                    ]}
                    keyboardType="numeric"
                    value={petInitValue}
                    onChangeText={setPetInitValue}
                    placeholder="0"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              )}

              <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.inputBg }]}
                  onPress={() => setShowInitModal(false)}
                >
                  <Text style={{ color: colors.text }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalBtn,
                    { backgroundColor: colors.success, flex: 1 },
                  ]}
                  onPress={confirmJoin}
                >
                  <Text style={{ color: colors.onSuccess, fontWeight: "bold" }}>
                    ENTRAR
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // --- TELA DE COMBATE ---
  return (
    <View style={styles.container}>
      <DamageEdgeOverlay triggerKey={damagePulseKey} />
      <CombatNotification
        visible={notification.visible}
        type={notification.type}
        source={notification.source}
        skill={notification.skill}
        value={notification.value}
        onHide={() => setNotification((prev) => ({ ...prev, visible: false }))}
      />
      {/* Banner de Turno */}
      <Animated.View
        style={[
          styles.turnBanner,
          isMyControl
            ? { backgroundColor: colors.success }
            : { backgroundColor: colors.surface },
          turnBannerAnimStyle,
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.turnBannerText, isMyControl && { color: colors.onSuccess }]}>
            {isMyTurn
              ? "SUA VEZ DE AGIR"
              : isPetTurn
                ? `🐾 VEZ DO SEU PET: ${currentActor?.name?.toUpperCase()}`
                : `VEZ DE: ${currentActor?.name?.toUpperCase() || "AGUARDANDO..."}`}
          </Text>
        </View>
        <ScalePressable haptic="medium" onPress={disconnect} style={styles.disconnectBtn}>
          <Ionicons
            name="close-circle"
            size={24}
            color={isMyControl ? colors.onSuccess : colors.error}
          />
        </ScalePressable>
      </Animated.View>

      {/* Área Principal */}
      {isMyControl ? (
        <View style={{ flex: 1 }}>
          {isPetTurn && (
            <View style={{ padding: 8, backgroundColor: colors.chipFill, borderBottomWidth: 1, borderBottomColor: colors.chipBorder, alignItems: "center" }}>
              <Text style={{ color: colors.chipText, fontWeight: "bold" }}>
                🐾 CONTROLANDO: {currentActor?.name}
              </Text>
            </View>
          )}
          <ActiveTurnInterface combatant={(isMyTurn ? myCombatantData : currentActor) as any} />
        </View>
      ) : (
        <FlatList
          data={combatants}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          renderItem={({ item }) => (
            <SpectatorCard
              item={item}
              activeTurnId={activeTurnId}
              colors={colors}
              isGm={false}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Conectado. Aguardando...</Text>
          }
        />
      )}

      {/* Overlay de Reação */}
      {!isMyControl && myCombatantData && (
        <ReactionOverlay combatant={myCombatantData as any} />
      )}

      <Modal
        visible={showVictoryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowVictoryModal(false)}
      >
        <View style={styles.victoryOverlay}>
          <View
            style={[styles.victoryCard, { backgroundColor: colors.surface }]}
          >
            <MaterialCommunityIcons name="crown" size={60} color={colors.gold} />
            <Text style={[styles.victoryTitle, { color: colors.text }]}>
              COMBATE ENCERRADO
            </Text>
            <Text style={[styles.victorySub, { color: colors.textSecondary }]}>
              O mestre finalizou o encontro.
              {"\n"}Seus recursos de turno foram restaurados.
            </Text>

            <TouchableOpacity
              style={styles.victoryBtn}
              onPress={() => setShowVictoryModal(false)}
            >
              <Text style={styles.victoryBtnText}>CONTINUAR</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <SavingThrowPromptModal
        visible={saveModalVisible}
        request={savingThrowRequest}
        character={character}
        onClose={() => {
          setSaveModalVisible(false);
          clearSavingThrowRequest();
        }}
        onSubmitSave={handleSubmitSavingThrow}
      />
    </View>
  );
}


const getStyles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    turnBanner: {
      padding: 12,
      paddingHorizontal: 16,
      alignItems: "center",
      borderBottomWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
    },
    turnBannerText: { fontWeight: "bold", fontSize: 16, color: colors.text },
    disconnectBtn: { padding: 4 },
    empty: { textAlign: "center", marginTop: 50, color: colors.textSecondary },

    // Estilos do Modal de Iniciativa (que ainda vive aqui pois é específico)
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 20,
      elevation: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "bold",
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    label: {
      fontSize: 12,
      fontWeight: "bold",
      color: colors.textSecondary,
      marginBottom: 6,
      textTransform: "uppercase",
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
    rollBtn: {
      backgroundColor: colors.primary,
      padding: 16,
      borderRadius: 8,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      marginBottom: 10,
    },
    rollBtnText: { color: colors.onPrimary, fontWeight: "bold", fontSize: 16 },
    modalBtn: {
      padding: 14,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    victoryOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.8)", // Fundo mais escuro
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    victoryCard: {
      width: "90%",
      borderRadius: 20,
      padding: 30,
      alignItems: "center",
      elevation: 10,
      borderWidth: 2,
      borderColor: colors.gold, // ouro do kit; border é não-texto (mínimo 3:1)
    },
    victoryTitle: {
      fontSize: 24,
      fontWeight: "900",
      textTransform: "uppercase",
      marginTop: 16,
      marginBottom: 8,
      letterSpacing: 1,
    },
    victorySub: {
      textAlign: "center",
      fontSize: 16,
      marginBottom: 24,
      lineHeight: 22,
    },
    victoryBtn: {
      backgroundColor: colors.success, // ação de confirmação, ink declarado
      paddingVertical: 14,
      paddingHorizontal: 30,
      borderRadius: 30,
      width: "100%",
      alignItems: "center",
    },
    victoryBtnText: {
      color: colors.onSuccess,
      fontWeight: "bold",
      fontSize: 16,
    },
  });
