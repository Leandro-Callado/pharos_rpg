import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import { NpcDetailPanel } from "@/components/gm/NpcDetailPanel";
import { AddNpcModal } from "@/components/modals/AddNpcModal";
import { gmButton, type Palette } from "@/constants/design-tokens";
import { NpcCard } from "@/components/rpg/NpcCard";
import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import { Character, NpcTemplate } from "@/types/rpg";
import { mapPlayerToNpc, npcToCombatant } from "@/utils/combatantFactory";
import { generateSafeId } from "@/utils/stringUtils";
import * as Clipboard from "expo-clipboard";

// Componentes

export default function NpcScreen() {
  const {
    npcLibrary,
    saveNpcToLibrary,
    deleteNpcFromLibrary,
    updateNpcInLibrary,
    addCombatant,
    combatants,
    isSyncingNpcs,
    syncNpcsWithServer,
  } = useCampaign();
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const { sendMessage, isConnected } = useWebSocket();
  const styles = useMemo(() => getStyles(colors), [colors]);
  // Sincronizando = botão desabilitado declarado, não alpha.
  const syncBtn = gmButton(colors, isSyncingNpcs ? "disabled" : "ghost");

  const [modalVisible, setModalVisible] = useState(false);
  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [selectedNpc, setSelectedNpc] = useState<NpcTemplate | null>(null);
  const [editingNpc, setEditingNpc] = useState<NpcTemplate | null>(null);
  const [quantity, setQuantity] = useState("1");

  const handleImportPlayerAsNpc = async () => {
    try {
      const content = await Clipboard.getStringAsync();

      if (!content) {
        showAlert("Erro", "A área de transferência está vazia.");
        return;
      }

      const parsedData = JSON.parse(content) as Character;

      if (!parsedData.name || !parsedData.stats) {
        showAlert(
          "Formato Inválido",
          "O texto copiado não parece ser uma ficha de personagem válida.",
        );
        return;
      }

      // Converte os dados do jogador para o NpcTemplate
      const mappedNpc = mapPlayerToNpc(parsedData);

      showAlert(
        "Importar Jogador",
        `Deseja adicionar "${parsedData.name}" como um NPC no bestiário?`,
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Salvar NPC",
            onPress: () => {
              saveNpcToLibrary(mappedNpc);
              showAlert("Sucesso", "Personagem adicionado ao bestiário!");
            },
          },
        ],
      );
    } catch {
      showAlert(
        "Erro",
        "Falha ao ler ou processar a ficha. O formato está correto?",
      );
    }
  };

  // --- HANDLERS ---
  const handleCreate = () => {
    setEditingNpc(null);
    setModalVisible(true);
  };

  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedNpcId, setFocusedNpcId] = useState<string | null>(null);

  const filteredNpcs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return npcLibrary;
    return npcLibrary.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        (n.ancestry || "").toLowerCase().includes(q) ||
        String(n.class || "").toLowerCase().includes(q),
    );
  }, [npcLibrary, searchQuery]);

  const focusedNpc = useMemo(() => {
    if (!filteredNpcs.length) return null;
    return filteredNpcs.find((n) => n.id === focusedNpcId) ?? filteredNpcs[0];
  }, [filteredNpcs, focusedNpcId]);

  const handleEdit = (npc: NpcTemplate) => {
    setEditingNpc(npc);
    setModalVisible(true);
  };

  const handleSaveNpc = (data: Partial<NpcTemplate>) => {
    if (editingNpc && editingNpc.id) {
      updateNpcInLibrary(editingNpc.id, data as NpcTemplate);
    } else {
      saveNpcToLibrary(data as Omit<NpcTemplate, "id">);
    }
  };

  const openCombatModal = (npc: NpcTemplate) => {
    setSelectedNpc(npc);
    setQuantity("1");
    setQtyModalVisible(true);
  };

  const handleDuplicate = (npc: NpcTemplate) => {
    // Cria uma cópia profunda para evitar referência
    const copy: NpcTemplate = {
      ...npc,
      id: "", // Limpa o ID para ser tratado como novo ao salvar
      name: `${npc.name} (Cópia)`,
    };

    setEditingNpc(copy); // Define como "editando" (mas sem ID, então salvará como novo)
    setModalVisible(true);
  };

  const confirmAddToCombat = () => {
    if (!selectedNpc) return;
    const qty = parseInt(quantity) || 1;

    const baseName = selectedNpc.name.replace(/ #\d+$/, "").trim();

    const existingSameName = combatants.filter(
      (c) => c.name === baseName || c.name.startsWith(`${baseName} #`),
    );

    let highestNumber = 0;
    if (existingSameName.length > 0) {
      existingSameName.forEach((c) => {
        if (c.name === baseName) {
          highestNumber = Math.max(highestNumber, 1);
        } else {
          const match = c.name.match(/ #(\d+)$/);
          if (match && match[1]) {
            highestNumber = Math.max(highestNumber, parseInt(match[1]));
          }
        }
      });
    }

    for (let i = 0; i < qty; i++) {
      const init =
        Math.floor(Math.random() * 20) + 1 + selectedNpc.initiativeBonus;

      const nextNumber = highestNumber + i + 1;

      const shouldNumber = qty > 1 || existingSameName.length > 0;

      const newCombatant = npcToCombatant(selectedNpc, init, nextNumber);

      if (!shouldNumber) {
        newCombatant.name = baseName;
        newCombatant.id = generateSafeId(baseName);
      } else {
        newCombatant.name = `${baseName} #${nextNumber}`;
      }

      // Envio
      if (isConnected) {
        sendMessage("GM_ADD_NPC", newCombatant);
      } else {
        addCombatant(
          newCombatant.name,
          newCombatant.hp.max,
          init,
          "npc",
          newCombatant,
        );
      }
    }

    const modeMsg = isConnected
      ? "enviados ao servidor"
      : "adicionados (Offline)";
    showAlert("Sucesso", `${qty}x ${baseName} ${modeMsg}.`);
    setQtyModalVisible(false);
  };

  const renderNpcList = () => (
    <FlatList
      data={filteredNpcs}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      renderItem={({ item }) => {
        const isFocused = isDesktop && focusedNpc?.id === item.id;
        return (
          <Pressable onPress={isDesktop ? () => setFocusedNpcId(item.id) : undefined}>
            <NpcCard
              item={item}
              focused={isFocused}
              onEdit={handleEdit}
              onDelete={deleteNpcFromLibrary}
              onCombat={openCombatModal}
              onDuplicate={handleDuplicate}
            />
          </Pressable>
        );
      }}
      ListEmptyComponent={
        <Text style={styles.empty}>
          {searchQuery.trim()
            ? "Nenhum NPC encontrado para a busca."
            : "Nenhum NPC no Bestiário."}
        </Text>
      }
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={async () => {
            await syncNpcsWithServer();
            showAlert("Sincronização", "Biblioteca de NPCs sincronizada com a nuvem!");
          }}
          disabled={isSyncingNpcs}
          style={[styles.iconBtn, syncBtn]}
        >
          <Ionicons
            name={isSyncingNpcs ? "sync-outline" : "cloud-done-outline"}
            size={22}
            color={syncBtn.color}
          />
          <Text style={{ marginLeft: 6, fontWeight: "600", fontSize: 13, color: syncBtn.color }}>
            {isSyncingNpcs ? "Sincronizando..." : "Sincronizar Nuvem"}
          </Text>
        </TouchableOpacity>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Buscar criatura..."
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <TouchableOpacity
          onPress={handleImportPlayerAsNpc}
          style={styles.iconBtn}
        >
          <Ionicons name="download-outline" size={22} color={colors.gmAccent} />
          <Text style={{ color: colors.gmAccent, marginLeft: 4, fontWeight: "600", fontSize: 13 }}>
            Importar Player
          </Text>
        </TouchableOpacity>
      </View>

      {isDesktop ? (
        <View style={styles.desktopSplit}>
          <View style={styles.desktopListCol}>{renderNpcList()}</View>
          <View style={styles.desktopDetailCol}>
            <NpcDetailPanel
              npc={focusedNpc}
              colors={colors}
              onAddToCombat={openCombatModal}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
            />
          </View>
        </View>
      ) : (
        renderNpcList()
      )}

      <TouchableOpacity style={styles.fab} onPress={handleCreate}>
        <Ionicons name="add" size={30} color={colors.onGmFill} />
      </TouchableOpacity>

      {/* MODAL COMPLEXO DE EDIÇÃO */}
      <AddNpcModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveNpc}
        initialData={editingNpc}
      />

      {/* MODAL QUANTIDADE (Mantido igual) */}
      <Modal visible={qtyModalVisible} animationType="fade" transparent>
        <View style={styles.overlay}>
          <View style={styles.qtyBox}>
            <Text style={styles.qtyTitle}>Adicionar ao Combate</Text>
            <Text
              style={{
                color: colors.textSecondary,
                marginBottom: 10,
                textAlign: "center",
              }}
            >
              Quantos {selectedNpc?.name}?
            </Text>
            <TextInput
              style={styles.qtyInput}
              keyboardType="numeric"
              value={quantity}
              onChangeText={setQuantity}
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                onPress={() => setQtyModalVisible(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirmAddToCombat}
                style={styles.confirmBtn}
              >
                <Text style={styles.saveText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    empty: { textAlign: "center", marginTop: 50, color: colors.textSecondary },
    topBar: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    searchWrap: {
      flex: 1,
      minWidth: 160,
      maxWidth: 320,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.inputBg,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
      paddingVertical: 2,
    },
    desktopSplit: {
      flex: 1,
      flexDirection: "row",
      gap: 16,
      paddingRight: 16,
      paddingBottom: 16,
    },
    desktopListCol: { flex: 1 },
    desktopDetailCol: { flex: 1.05, paddingTop: 16 },
    screenTitle: { fontSize: 20, fontWeight: "bold", color: colors.text },
    // O chip do botão (ghost/disabled) só parece um chip se tiver raio e respiro:
    // sem isto o filete de 1 px virava um retângulo colado no ícone.
    iconBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 10,
    },

    // Botão Flutuante (FAB)
    fab: {
      position: "absolute",
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.gmFill, // vinho do mestre
      // o filete define o limite do FAB: em paletas escuras o bordô não se
      // separa do fundo (1,12:1 em E escuro)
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

    // Modal de Quantidade
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      padding: 20,
      alignItems: "center",
    },
    qtyBox: {
      backgroundColor: colors.surface,
      padding: 20,
      borderRadius: 12,
      width: "80%",
      elevation: 5,
      borderWidth: 1,
      borderColor: colors.border,
    },
    qtyTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "bold",
      textAlign: "center",
      marginBottom: 12,
    },
    qtyInput: {
      backgroundColor: colors.inputBg,
      fontSize: 24,
      fontWeight: "bold",
      textAlign: "center",
      padding: 12,
      borderRadius: 8,
      color: colors.text,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalBtns: { flexDirection: "row", gap: 10 },
    cancelBtn: {
      flex: 1,
      padding: 12,
      backgroundColor: colors.inputBg,
      alignItems: "center",
      borderRadius: 8,
    },
    confirmBtn: {
      flex: 1,
      padding: 12,
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      alignItems: "center",
      borderRadius: 8,
    },
    cancelText: { color: colors.textSecondary, fontWeight: "bold" },
    saveText: { color: colors.onGmFill, fontWeight: "bold" },
  });
