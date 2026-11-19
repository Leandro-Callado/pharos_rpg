import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

// Contextos e Hooks
import { gmButton, RADIUS, SPACE, TYPE } from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";

// Componentes
import { CombatantCard } from "@/components/gm/CombatantCard";
import { AreaAttackModal } from "@/components/modals/AreaAttackModal";
import { ActionCostType, AttributeName, Combatant } from "@/types/rpg";

export default function GMCombatScreen() {
  const { combatants, addCombatant, sortCombat, clearCombat, updateCombatant } = useCampaign();
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const { isConnected, sendMessage, submittedSavingThrows, clearSubmittedSavingThrows } = useWebSocket();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;
  const router = useRouter();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [modalVisible, setModalVisible] = useState(false);

  // Estados do Modal "Adicionar Manual"
  const [manualName, setManualName] = useState("");
  const [manualHp, setManualHp] = useState("");
  const [manualInit, setManualInit] = useState("");
  const [manualAc, setManualAc] = useState("");

  const handleAddManual = () => {
    let finalName = manualName.trim() || "Inimigo";

    // Lógica para evitar nomes duplicados no manual
    // Conta quantos começam com esse nome
    const existingCount = combatants.filter(
      (c) => c.name === finalName || c.name.startsWith(`${finalName} #`),
    ).length;

    if (existingCount > 0) {
      finalName = `${finalName} #${existingCount + 1}`;
    }

    addCombatant(
      finalName,
      parseInt(manualHp) || 10,
      parseInt(manualInit) || 0,
      "npc",
      { armorClass: parseInt(manualAc) || 10 },
    );

    setModalVisible(false);
    setManualName("");
    setManualInit("");
    setManualHp("");
    setManualAc("");
  };

  const [areaAttackModalOpen, setAreaAttackModalOpen] = useState(false);

  const handleConfirmAreaAttack = (
    targetResults: {
      targetId: string;
      damageAmount: number;
      passed?: boolean;
      roll?: number;
      total?: number;
    }[],
    baseDamage: number,
    saveDC: number,
    saveAttribute: AttributeName,
    actionName?: string,
    actionCost?: ActionCostType,
    focusCost?: number,
  ) => {
    targetResults.forEach((t) => {
      if (t.damageAmount > 0) {
        const actor = combatants.find((c) => c.id === t.targetId);
        if (actor) {
          const newHp = Math.max(0, actor.hp.current - t.damageAmount);
          updateCombatant(t.targetId, "hp", { ...actor.hp, current: newHp });
        }
      }
    });
    const hitCount = targetResults.filter((t) => t.damageAmount > 0).length;
    showAlert(
      "Dano em Área Aplicado",
      `${actionName || "Ataque em Área"} (CD ${saveDC} ${saveAttribute})\n${hitCount} de ${targetResults.length} alvos sofreram dano.`,
    );
  };

  const defaultAttacker: Combatant = combatants[0] || {
    id: "gm",
    name: "Mestre",
    type: "gm",
    level: 1,
    attributes: {
      Destreza: { name: "Destreza", value: 10, modifier: 0 },
      Força: { name: "Força", value: 10, modifier: 0 },
      Constituição: { name: "Constituição", value: 10, modifier: 0 },
      Inteligência: { name: "Inteligência", value: 10, modifier: 0 },
      Sabedoria: { name: "Sabedoria", value: 10, modifier: 0 },
      Carisma: { name: "Carisma", value: 10, modifier: 0 },
    },
    hp: { current: 10, max: 10 },
    focus: { current: 10, max: 10 },
    armorClass: 10,
    initiative: 0,
    turnActions: { standard: true, bonus: true, reaction: true },
    deathSaves: { successes: 0, failures: 0 },
    stances: [],
    skills: [],
    spells: [],
    weapons: {},
    conditions: [],
  };

  const combatantList = (
    <FlatList
      data={combatants}
      renderItem={({ item }) => <CombatantCard item={item} />}
      keyExtractor={(i) => i.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      ListEmptyComponent={
        <Text style={styles.empty}>
          A mesa está vazia.{"\n"}Adicione combatentes pelo Bestiário ou botão
          abaixo.
        </Text>
      }
    />
  );

  const solidBtn = gmButton(colors, "solid");
  const ghostBtn = gmButton(colors, "ghost");

  return (
    <View style={styles.container}>
      {/* Header do Mestre */}
      <View style={styles.gmHeader}>
        <Text style={styles.gmTitle}>Turno</Text>
        <View style={{ flexDirection: "row", gap: 15, alignItems: "center" }}>
          <TouchableOpacity
            onPress={() => {
              if (combatants.length === 0) {
                showAlert("Atenção", "Adicione combatentes à mesa para realizar um ataque em área.");
                return;
              }
              setAreaAttackModalOpen(true);
            }}
          >
            <MaterialCommunityIcons name="image-filter-vintage" size={24} color={colors.gmAccent} />
          </TouchableOpacity>
          <TouchableOpacity onPress={sortCombat}>
            <Ionicons name="filter" size={24} color={colors.gmAccent} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              showAlert("Limpar", "Remover todos os combatentes?", [
                { text: "Sim", onPress: clearCombat, style: "destructive" },
                { text: "Não", style: "cancel" },
              ])
            }
          >
            <Ionicons name="trash" size={24} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista de Combatentes */}
      {isDesktop ? (
        <View style={styles.desktopSplit}>
          <View style={styles.desktopListCol}>{combatantList}</View>
          <View style={styles.desktopSideCol}>
            <View style={styles.prepCard}>
              <Text style={styles.prepEyebrow}>Preparação de Combate</Text>
              <Text style={styles.prepTitle}>
                {combatants.length} {combatants.length === 1 ? "combatente" : "combatentes"}
              </Text>
              <Text style={styles.prepBody}>
                {isConnected
                  ? "Mesa conectada: combatentes sincronizam com os jogadores."
                  : "Modo local: organize a ordem de iniciativa antes de iniciar os turnos."}
              </Text>
              <TouchableOpacity
                style={[styles.prepBtn, { backgroundColor: solidBtn.backgroundColor, borderColor: solidBtn.borderColor }]}
                onPress={() => router.push("/(gm)/gm-combat-screen")}
              >
                <Ionicons name="shield-outline" size={16} color={solidBtn.color} />
                <Text style={[styles.prepBtnText, { color: solidBtn.color }]}>
                  Abrir HUD de Turnos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.prepBtn, { backgroundColor: ghostBtn.backgroundColor, borderColor: ghostBtn.borderColor }]}
                onPress={() => setModalVisible(true)}
              >
                <Ionicons name="person-add-outline" size={16} color={ghostBtn.color} />
                <Text style={[styles.prepBtnText, { color: ghostBtn.color }]}>
                  Adicionar Manual
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.prepBtn, { backgroundColor: ghostBtn.backgroundColor, borderColor: ghostBtn.borderColor }]}
                onPress={sortCombat}
              >
                <Ionicons name="filter-outline" size={16} color={ghostBtn.color} />
                <Text style={[styles.prepBtnText, { color: ghostBtn.color }]}>
                  Ordenar Iniciativa
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        combatantList
      )}

      {/* Botão Flutuante (Add Manual) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="person-add" size={24} color={colors.onGmFill} />
      </TouchableOpacity>

      {/* Modal Manual */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Adicionar Rápido</Text>

            <TextInput
              style={styles.input}
              placeholder="Nome (Ex: Goblin)"
              placeholderTextColor={colors.textSecondary}
              value={manualName}
              onChangeText={setManualName}
              autoFocus
            />

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TextInput
                style={[styles.input, styles.rowInput]}
                placeholder="HP"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={manualHp}
                onChangeText={setManualHp}
              />
              <TextInput
                style={[styles.input, styles.rowInput]}
                placeholder="Init"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={manualInit}
                onChangeText={setManualInit}
              />
              <TextInput
                style={[styles.input, styles.rowInput]}
                placeholder="CA"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={manualAc}
                onChangeText={setManualAc}
              />
            </View>

            <TouchableOpacity onPress={handleAddManual} style={styles.addBtn}>
              <Text style={{ color: colors.onGmFill, fontWeight: "bold" }}>
                Adicionar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={{ marginTop: 15, alignItems: "center" }}
            >
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <AreaAttackModal
        visible={areaAttackModalOpen}
        onClose={() => {
          setAreaAttackModalOpen(false);
          clearSubmittedSavingThrows();
        }}
        attacker={defaultAttacker}
        potentialTargets={combatants}
        onConfirmAreaAttack={(...args) => {
          handleConfirmAreaAttack(...args);
          clearSubmittedSavingThrows();
        }}
        isGm={true}
        onRequestSavingThrows={
          isConnected
            ? (payload: any) => {
                sendMessage("REQUEST_SAVING_THROW", payload);
                showAlert(
                  "Salvaguardas Solicitadas",
                  "Os jogadores foram notificados em seus dispositivos.",
                );
              }
            : undefined
        }
        incomingSubmissions={submittedSavingThrows}
      />
    </View>
  );
}

const getStyles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    gmHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      padding: 16,
      borderBottomWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: "center",
    },
    gmTitle: { fontSize: 20, fontWeight: "bold", color: colors.text },
    empty: {
      textAlign: "center",
      marginTop: 50,
      color: colors.textSecondary,
      lineHeight: 24,
    },
    desktopSplit: {
      flex: 1,
      flexDirection: "row",
      gap: SPACE.md,
      paddingRight: SPACE.md,
    },
    desktopListCol: { flex: 1.35 },
    desktopSideCol: { width: 320, paddingTop: SPACE.md },
    prepCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.md,
      gap: SPACE.sm,
    },
    prepEyebrow: {
      color: colors.gmAccent,
      fontSize: TYPE.label,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    prepTitle: { color: colors.text, fontSize: TYPE.h2, fontWeight: "800" },
    prepBody: { color: colors.textSecondary, fontSize: TYPE.body, lineHeight: 20 },
    prepBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.xs,
      paddingVertical: 11,
      borderRadius: RADIUS.md,
      borderWidth: 1,
    },
    prepBtnText: { fontSize: TYPE.body, fontWeight: "700" },

    // FAB e Modal (Estilos mantidos para consistência visual)
    fab: {
      position: "absolute",
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.gmFill, // vinho do mestre
      // Em paletas escuras o bordô não se separa do fundo (1,12:1 em E): o
      // filete de vinho claro é o que desenha o FAB.
      borderWidth: 1,
      borderColor: colors.gmAccent,
      alignItems: "center",
      justifyContent: "center",
      elevation: 5,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
    },
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      padding: 20,
      alignItems: "center",
    },
    modal: {
      backgroundColor: colors.surface,
      padding: 24,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      width: "100%",
      maxWidth: 400,
      elevation: 10,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 20,
      textAlign: "center",
    },
    input: {
      backgroundColor: colors.inputBg,
      padding: 12,
      borderRadius: 8,
      marginBottom: 12,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      minWidth: 0,
    },
    rowInput: {
      flex: 1,
      minWidth: 0,
    },
    addBtn: {
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      padding: 14,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 8,
    },
  });
