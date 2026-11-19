import { ThemeColors } from "@/constants/theme";
import { gmButton } from "@/constants/design-tokens";
import { useCampaignMeta } from "@/context/CampaignContext";
import { CampaignEncounterMonster } from "@/services/campaignApi";
import { bestiaryCount, bestiaryEncounterMonster } from "@/services/encounterBestiary";
import { npcToCombatant } from "@/utils/combatantFactory";
import { listAllEncounterCandidates } from "@/utils/npcCompendiumMigration";
import React, { useMemo, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";

interface Props {
  colors: ThemeColors;
  onAdd: (monster: CampaignEncounterMonster) => void;
}

type PickerTab = "npcs" | "creatures";

/** Seleciona uma cópia da ficha (NPC ou Criatura) sem alterar a biblioteca nem iniciar combate. */
export function EncounterBestiaryPicker({ colors, onAdd }: Props) {
  const { npcLibrary } = useCampaignMeta();
  const [tab, setTab] = useState<PickerTab>("npcs");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState("1");

  const { npcs, creatures } = useMemo(
    () => listAllEncounterCandidates(npcLibrary),
    [npcLibrary],
  );
  const activePool = tab === "npcs" ? npcs : creatures;
  const filteredPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activePool;
    return activePool.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.region ?? "").toLowerCase().includes(q),
    );
  }, [activePool, search]);

  const selected = [...npcs, ...creatures].find((npc) => npc.id === selectedId);
  const count = bestiaryCount(quantity);

  return <View style={{ gap: 8, marginVertical: 12 }}>
    <Text style={{ color: colors.text, fontWeight: "700" }}>Adicionar do bestiário</Text>
    <Text style={{ color: colors.textSecondary }}>Uma cópia da ficha é salva no encontro; mudanças posteriores no bestiário não a atualizam.</Text>
    <Text style={{ color: colors.textSecondary }}>Para carregar foco, fases, magias e façanhas no combate, o servidor precisa estar atualizado.</Text>
    <View style={{ flexDirection: "row", gap: 8 }}>
      {(["npcs", "creatures"] as PickerTab[]).map((key) => {
        const active = tab === key;
        return (
          <TouchableOpacity
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => { setTab(key); setSelectedId(null); }}
            style={[{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: active ? colors.gmAccent : colors.border }, active ? gmButton(colors, "solid") : null]}
          >
            <Text style={{ color: active ? gmButton(colors, "solid").color : colors.text, fontWeight: "700" }}>
              {key === "npcs" ? `NPCs (${npcs.length})` : `Criaturas (${creatures.length})`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
    <TextInput
      accessibilityLabel="Filtrar bestiário do encontro"
      placeholder="Buscar por nome ou região..."
      placeholderTextColor={colors.textSecondary}
      value={search}
      onChangeText={setSearch}
      style={{ color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 6, padding: 8 }}
    />
    {filteredPool.length === 0 && (
      <Text style={{ color: colors.textSecondary }}>
        {activePool.length === 0 ? "Bestiário vazio nesta aba." : "Nenhum item encontrado para a busca."}
      </Text>
    )}
    {filteredPool.map((npc) => <TouchableOpacity key={npc.id} accessibilityRole="button"
      accessibilityState={{ selected: selectedId === npc.id }} onPress={() => setSelectedId(npc.id)}
      style={{ borderWidth: 1, borderColor: selectedId === npc.id ? colors.gmAccent : colors.border, borderRadius: 6, padding: 8 }}>
      <Text style={{ color: colors.text }}>
        {npc.name} · PV {npc.maxHp} · CA {npc.armorClass} · Foco {npc.maxFocus}
        {npc.legendaryActionsMax ? ` · ${npc.legendaryActionsMax} Ações Lendárias` : ""}
      </Text>
    </TouchableOpacity>)}
    {!!selected && <View style={{ gap: 8 }}>
      <Text style={{ color: colors.text }}>Quantidade de {selected.name} (1 a 100)</Text>
      <TextInput accessibilityLabel="Quantidade do bestiário" keyboardType="numeric" value={quantity} onChangeText={setQuantity}
        style={{ color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 6, padding: 8 }} />
      {!count && <Text accessibilityRole="alert" style={{ color: colors.error }}>Informe um número inteiro de 1 a 100.</Text>}
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !count }} disabled={!count}
        onPress={() => { if (!count) return; onAdd(bestiaryEncounterMonster(selected, count, npcToCombatant(selected, 0))); setSelectedId(null); setQuantity("1"); }}
        style={[{ alignSelf: "flex-start", padding: 9, borderRadius: 6 }, gmButton(colors, count ? "solid" : "disabled")]}>
        <Text style={{ color: gmButton(colors, count ? "solid" : "disabled").color, fontWeight: "700" }}>Adicionar ao encontro</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={() => { setSelectedId(null); setQuantity("1"); }}>
        <Text style={{ color: colors.textSecondary }}>Cancelar seleção</Text>
      </TouchableOpacity>
    </View>}
  </View>;
}
