import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import { CompendiumDetailPanel } from "@/components/gm/CompendiumDetailPanel";
import { NpcDetailPanel } from "@/components/gm/NpcDetailPanel";
import { AddNpcModal } from "@/components/modals/AddNpcModal";
import {
  CompendiumEntryModal,
  type CompendiumEntryDraft,
} from "@/components/modals/CompendiumEntryModal";
import { NpcCard } from "@/components/rpg/NpcCard";
import { gmButton, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCampaign } from "@/context/CampaignContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import { COMPENDIUM_REGIONS } from "@/data/compendiumData";
import { useGmCompendium } from "@/hooks/useGmCompendium";
import { Character, NpcTemplate } from "@/types/rpg";
import { mapPlayerToNpc, npcToCombatant } from "@/utils/combatantFactory";
import { isCreatureTemplate } from "@/utils/npcCompendiumMigration";
import { generateSafeId } from "@/utils/stringUtils";

type BestiaryTab = "npcs" | "fauna" | "flora";

const VISIBILITY_LABELS = { gm: "Oculto", party: "Todos", selected: "Selecionar" } as const;

export default function NpcScreen() {
  const {
    npcLibrary,
    saveNpcToLibrary,
    deleteNpcFromLibrary,
    updateNpcInLibrary,
    migrateNpcToCreature,
    addCombatant,
    combatants,
    isSyncingNpcs,
    syncNpcsWithServer,
  } = useCampaign();
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const { sendMessage, isConnected } = useWebSocket();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;

  const [activeTab, setActiveTab] = useState<BestiaryTab>("npcs");
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("Todas");
  const [focusedNpcId, setFocusedNpcId] = useState<string | null>(null);
  const [focusedCompId, setFocusedCompId] = useState<string | null>(null);
  const [mobileCompDetailOpen, setMobileCompDetailOpen] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingNpc, setEditingNpc] = useState<NpcTemplate | null>(null);
  const [compModalVisible, setCompModalVisible] = useState(false);
  const [editingComp, setEditingComp] = useState<CompendiumEntryDraft | null>(null);

  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [selectedNpc, setSelectedNpc] = useState<NpcTemplate | null>(null);
  const [quantity, setQuantity] = useState("1");

  const compendium = useGmCompendium(npcLibrary);
  const syncBtn = gmButton(colors, isSyncingNpcs ? "disabled" : "ghost");
  const solidBtn = gmButton(colors, "solid");

  const npcsOnly = useMemo(
    () => npcLibrary.filter((n) => !isCreatureTemplate(n)),
    [npcLibrary],
  );

  const filteredNpcs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return npcsOnly;
    return npcsOnly.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        (n.ancestry || "").toLowerCase().includes(q) ||
        String(n.class || "").toLowerCase().includes(q),
    );
  }, [npcsOnly, searchQuery]);

  const focusedNpc = useMemo(() => {
    if (!filteredNpcs.length) return null;
    return filteredNpcs.find((n) => n.id === focusedNpcId) ?? filteredNpcs[0];
  }, [filteredNpcs, focusedNpcId]);

  const filteredCompendium = useMemo(() => {
    if (activeTab === "npcs") return [];
    const q = searchQuery.trim().toLowerCase();
    return compendium.items.filter((item) => {
      if (item.kind !== activeTab) return false;
      if (regionFilter !== "Todas" && item.region !== regionFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [compendium.items, activeTab, regionFilter, searchQuery]);

  const focusedComp = useMemo(() => {
    if (!filteredCompendium.length) return null;
    return filteredCompendium.find((c) => c.id === focusedCompId) ?? filteredCompendium[0];
  }, [filteredCompendium, focusedCompId]);

  const handleImportPlayerAsNpc = async () => {
    try {
      const content = await Clipboard.getStringAsync();
      if (!content) return showAlert("Erro", "A área de transferência está vazia.");
      const parsedData = JSON.parse(content) as Character;
      if (!parsedData.name || !parsedData.stats) {
        return showAlert("Formato Inválido", "O texto copiado não parece ser uma ficha válida.");
      }
      const mappedNpc = mapPlayerToNpc(parsedData);
      showAlert("Importar Jogador", `Deseja adicionar "${parsedData.name}" como NPC?`, [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Salvar NPC",
          onPress: () => {
            saveNpcToLibrary(mappedNpc);
            showAlert("Sucesso", "Personagem adicionado ao bestiário!");
          },
        },
      ]);
    } catch {
      showAlert("Erro", "Falha ao ler ou processar a ficha.");
    }
  };

  const handleSaveNpc = (data: Partial<NpcTemplate>) => {
    if (editingNpc && editingNpc.id && npcLibrary.some((n) => n.id === editingNpc.id)) {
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

  const confirmAddToCombat = () => {
    if (!selectedNpc) return;
    const qty = parseInt(quantity, 10) || 1;
    const baseName = selectedNpc.name.replace(/ #\d+$/, "").trim();
    const existingSameName = combatants.filter(
      (c) => c.name === baseName || c.name.startsWith(`${baseName} #`),
    );
    let highest = 0;
    existingSameName.forEach((c) => {
      if (c.name === baseName) highest = Math.max(highest, 1);
      const m = c.name.match(/ #(\d+)$/);
      if (m?.[1]) highest = Math.max(highest, parseInt(m[1], 10));
    });

    for (let i = 0; i < qty; i++) {
      const init = Math.floor(Math.random() * 20) + 1 + selectedNpc.initiativeBonus;
      const nextNum = highest + i + 1;
      const shouldNumber = qty > 1 || existingSameName.length > 0;
      const c = npcToCombatant(selectedNpc, init, nextNum);
      if (!shouldNumber) {
        c.name = baseName;
        c.id = generateSafeId(baseName);
      } else {
        c.name = `${baseName} #${nextNum}`;
      }
      if (isConnected) sendMessage("GM_ADD_NPC", c);
      else addCombatant(c.name, c.hp.max, init, "npc", c);
    }
    showAlert("Sucesso", `${qty}x ${baseName} ${isConnected ? "enviados ao servidor" : "adicionados (Offline)"}.`);
    setQtyModalVisible(false);
  };

  const renderCompendiumList = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.regionWrap}>
        {COMPENDIUM_REGIONS.map((reg) => {
          const chip = gmButton(colors, regionFilter === reg ? "solid" : "ghost");
          return (
            <TouchableOpacity
              key={reg}
              style={[styles.regionChip, { backgroundColor: chip.backgroundColor, borderColor: chip.borderColor }]}
              onPress={() => setRegionFilter(reg)}
            >
              <Text style={[styles.regionChipText, { color: chip.color }]}>{reg}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.sectionCounter}>
        {activeTab === "fauna" ? "FAUNA" : "HERBÁRIO"} · {filteredCompendium.length} NESTA REGIÃO
      </Text>
      <FlatList
        data={filteredCompendium}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, gap: 8 }}
        renderItem={({ item }) => {
          const active = isDesktop && focusedComp?.id === item.id;
          const img = item.imageUri ? { uri: item.imageUri } : item.imageAsset;
          return (
            <Pressable
              onPress={() => {
                setFocusedCompId(item.id);
                if (!isDesktop) setMobileCompDetailOpen(true);
              }}
              style={[styles.compCard, active && styles.compCardActive]}
            >
              {img ? (
                <Image source={img} style={styles.compThumb} />
              ) : (
                <View style={styles.compThumbFallback}>
                  <Ionicons name={item.kind === "fauna" ? "paw-outline" : "leaf-outline"} size={18} color={colors.gmAccent} />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.compName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.compMeta} numberOfLines={1}>
                  {item.region} · {item.kind === "fauna" ? item.dangerLabel : item.materialLabel}
                </Text>
              </View>
              <View style={styles.visBadge}>
                <Text style={styles.visBadgeText}>{VISIBILITY_LABELS[item.visibility]}</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>Nenhuma entrada nesta região.</Text>}
      />
    </View>
  );

  const compPanel = (
    <CompendiumDetailPanel
      item={focusedComp}
      colors={colors}
      members={compendium.members}
      hasCampaign={compendium.hasCampaign}
      savingVisibility={compendium.savingVisibility}
      onSaveVisibility={async (item, vis, memberIds) => {
        try {
          await compendium.saveVisibility(item, vis, memberIds);
          showAlert("Visibilidade", `Visibilidade de "${item.name}" salva.`);
        } catch {
          showAlert("Erro", "Não foi possível salvar a visibilidade.");
        }
      }}
      onEditCombatStatus={(item) => {
        if (!item.combatTemplate) return;
        setEditingNpc(item.combatTemplate);
        setModalVisible(true);
      }}
      onAddToCombat={(item) =>
        item.combatTemplate &&
        openCombatModal({
          ...item.combatTemplate,
          compendiumSlug: item.slug,
          image: item.imageUri ?? item.combatTemplate.image,
        })
      }
      onEditEntry={(item) => {
        setEditingComp({
          id: item.id.startsWith("catalog-") ? undefined : item.id,
          slug: item.slug,
          kind: item.kind,
          name: item.name,
          subtitle: item.subtitle,
          region: item.region,
          subtype: item.subtype,
          dangerLabel: item.dangerLabel,
          materialLabel: item.materialLabel,
          lore: item.lore,
          image: item.imageUri ?? null,
        });
        setCompModalVisible(true);
      }}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.segmentRow}>
          {([
            { key: "npcs", label: "NPCs" },
            { key: "fauna", label: "Fauna" },
            { key: "flora", label: "Herbário" },
          ] as const).map((tab) => {
            const btn = gmButton(colors, activeTab === tab.key ? "solid" : "ghost");
            return (
              <TouchableOpacity
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === tab.key }}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.segmentBtn, { backgroundColor: btn.backgroundColor, borderColor: btn.borderColor }]}
              >
                <Text style={[styles.segmentText, { color: btn.color }]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={activeTab === "npcs" ? "Buscar NPC..." : "Buscar espécie ou região..."}
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <View style={styles.topActions}>
          {activeTab === "npcs" ? (
            <>
              <TouchableOpacity
                onPress={async () => {
                  await syncNpcsWithServer();
                  showAlert("Sincronização", "Biblioteca sincronizada com a nuvem!");
                }}
                disabled={isSyncingNpcs}
                style={[styles.iconBtn, syncBtn]}
              >
                <Ionicons name={isSyncingNpcs ? "sync-outline" : "cloud-done-outline"} size={18} color={syncBtn.color} />
                <Text style={{ fontWeight: "600", fontSize: 12, color: syncBtn.color }}>
                  {isSyncingNpcs ? "Sincronizando..." : "Sincronizar"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleImportPlayerAsNpc} style={styles.iconBtn}>
                <Ionicons name="download-outline" size={18} color={colors.gmAccent} />
                <Text style={{ color: colors.gmAccent, fontWeight: "600", fontSize: 12 }}>Importar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setEditingComp(null);
                setCompModalVisible(true);
              }}
              style={[styles.iconBtn, { backgroundColor: solidBtn.backgroundColor, borderColor: solidBtn.borderColor }]}
            >
              <Ionicons name="add" size={18} color={solidBtn.color} />
              <Text style={{ color: solidBtn.color, fontWeight: "700", fontSize: 12 }}>Nova entrada</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {activeTab === "npcs" ? (
        isDesktop ? (
          <View style={styles.desktopSplit}>
            <View style={styles.desktopListCol}>
              <FlatList
                data={filteredNpcs}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
                renderItem={({ item }) => (
                  <Pressable onPress={() => setFocusedNpcId(item.id)}>
                    <NpcCard
                      item={item}
                      focused={focusedNpc?.id === item.id}
                      onEdit={(n) => { setEditingNpc(n); setModalVisible(true); }}
                      onDelete={deleteNpcFromLibrary}
                      onCombat={openCombatModal}
                      onDuplicate={(n) => { setEditingNpc({ ...n, id: "", name: `${n.name} (Cópia)` }); setModalVisible(true); }}
                    />
                  </Pressable>
                )}
                ListEmptyComponent={<Text style={styles.empty}>Nenhum NPC no Bestiário.</Text>}
              />
            </View>
            <View style={styles.desktopDetailCol}>
              <NpcDetailPanel
                npc={focusedNpc}
                colors={colors}
                onAddToCombat={openCombatModal}
                onEdit={(n) => { setEditingNpc(n); setModalVisible(true); }}
                onDuplicate={(n) => { setEditingNpc({ ...n, id: "", name: `${n.name} (Cópia)` }); setModalVisible(true); }}
                onMigrateToCreature={(n) => {
                  migrateNpcToCreature(n.id);
                  setActiveTab("fauna");
                  showAlert("Migrado", `"${n.name}" foi movido para Fauna.`);
                }}
              />
            </View>
          </View>
        ) : (
          <FlatList
            data={filteredNpcs}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            renderItem={({ item }) => (
              <NpcCard
                item={item}
                onEdit={(n) => { setEditingNpc(n); setModalVisible(true); }}
                onDelete={deleteNpcFromLibrary}
                onCombat={openCombatModal}
                onDuplicate={(n) => { setEditingNpc({ ...n, id: "", name: `${n.name} (Cópia)` }); setModalVisible(true); }}
              />
            )}
            ListEmptyComponent={<Text style={styles.empty}>Nenhum NPC no Bestiário.</Text>}
          />
        )
      ) : isDesktop ? (
        <View style={styles.desktopSplit}>
          <View style={styles.desktopListCol}>{renderCompendiumList()}</View>
          <View style={styles.desktopDetailCol}>{compPanel}</View>
        </View>
      ) : (
        renderCompendiumList()
      )}

      {activeTab === "npcs" && (
        <TouchableOpacity style={styles.fab} onPress={() => { setEditingNpc(null); setModalVisible(true); }}>
          <Ionicons name="add" size={30} color={colors.onGmFill} />
        </TouchableOpacity>
      )}

      <Modal visible={mobileCompDetailOpen && !isDesktop} animationType="slide" onRequestClose={() => setMobileCompDetailOpen(false)}>
        <View style={[styles.container, { padding: SPACE.md }]}>
          <TouchableOpacity onPress={() => setMobileCompDetailOpen(false)} style={styles.mobileBackBtn}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
            <Text style={{ color: colors.text, fontWeight: "700" }}>Voltar à lista</Text>
          </TouchableOpacity>
          {compPanel}
        </View>
      </Modal>

      <AddNpcModal visible={modalVisible} onClose={() => setModalVisible(false)} onSave={handleSaveNpc} initialData={editingNpc} />
      <CompendiumEntryModal
        visible={compModalVisible}
        colors={colors}
        initialKind={activeTab === "flora" ? "flora" : "fauna"}
        initialEntry={editingComp}
        onClose={() => setCompModalVisible(false)}
        onSave={async (draft) => {
          try {
            await compendium.saveCustomEntry(draft);
            showAlert("Salvo", `"${draft.name}" atualizado no compêndio.`);
          } catch {
            showAlert("Erro", "Não foi possível salvar a entrada.");
          }
        }}
      />

      <Modal visible={qtyModalVisible} animationType="fade" transparent>
        <View style={styles.overlay}>
          <View style={styles.qtyBox}>
            <Text style={styles.qtyTitle}>Adicionar ao Combate</Text>
            <Text style={{ color: colors.textSecondary, marginBottom: 10, textAlign: "center" }}>Quantos {selectedNpc?.name}?</Text>
            <TextInput style={styles.qtyInput} keyboardType="numeric" value={quantity} onChangeText={setQuantity} autoFocus selectTextOnFocus />
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setQtyModalVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmAddToCombat} style={styles.confirmBtn}>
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
    empty: { textAlign: "center", marginTop: 40, color: colors.textSecondary },
    topBar: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
    segmentRow: { flexDirection: "row", gap: 6 },
    segmentBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.sm, borderWidth: 1 },
    segmentText: { fontSize: TYPE.label, fontWeight: "700" },
    topActions: { flexDirection: "row", gap: 8, alignItems: "center" },
    searchWrap: { flex: 1, minWidth: 160, maxWidth: 280, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
    searchInput: { flex: 1, color: colors.text, fontSize: 13, paddingVertical: 2, minWidth: 0 },
    desktopSplit: { flex: 1, flexDirection: "row", gap: 16, paddingRight: 16, paddingBottom: 16 },
    desktopListCol: { flex: 1 },
    desktopDetailCol: { flex: 1.05, paddingTop: 4 },
    iconBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
    regionWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 16, paddingBottom: 4 },
    regionChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1 },
    regionChipText: { fontSize: 12, fontWeight: "700" },
    sectionCounter: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "700", paddingHorizontal: 16, paddingVertical: 8 },
    compCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, padding: 10 },
    compCardActive: { borderColor: colors.gmAccent, backgroundColor: colors.chipFill },
    compThumb: { width: 42, height: 42, borderRadius: RADIUS.sm, backgroundColor: colors.chipFill },
    compThumbFallback: { width: 42, height: 42, borderRadius: RADIUS.sm, backgroundColor: colors.chipFill, alignItems: "center", justifyContent: "center" },
    compName: { fontSize: TYPE.body, color: colors.text, fontWeight: "700" },
    compMeta: { fontSize: TYPE.label, color: colors.textSecondary },
    visBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill, backgroundColor: colors.chipFill, borderWidth: 1, borderColor: colors.border },
    visBadgeText: { fontSize: 11, color: colors.textSecondary, fontWeight: "700" },
    mobileBackBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10 },
    fab: { position: "absolute", bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.gmFill, borderWidth: 1, borderColor: colors.gmAccent, alignItems: "center", justifyContent: "center", elevation: 5, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 3 },
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20, alignItems: "center" },
    qtyBox: { backgroundColor: colors.surface, padding: 20, borderRadius: 12, width: "80%", maxWidth: 360, borderWidth: 1, borderColor: colors.border },
    qtyTitle: { color: colors.text, fontSize: 18, fontWeight: "bold", textAlign: "center", marginBottom: 12 },
    qtyInput: { backgroundColor: colors.inputBg, fontSize: 24, fontWeight: "bold", textAlign: "center", padding: 12, borderRadius: 8, color: colors.text, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
    modalBtns: { flexDirection: "row", gap: 10 },
    cancelBtn: { flex: 1, padding: 12, backgroundColor: colors.inputBg, alignItems: "center", borderRadius: 8 },
    confirmBtn: { flex: 1, padding: 12, backgroundColor: colors.gmFill, borderWidth: 1, borderColor: colors.gmAccent, alignItems: "center", borderRadius: 8 },
    cancelText: { color: colors.textSecondary, fontWeight: "bold" },
    saveText: { color: colors.onGmFill, fontWeight: "bold" },
  });
