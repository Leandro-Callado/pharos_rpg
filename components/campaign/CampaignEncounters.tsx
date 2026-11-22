import { ThemeColors } from "@/constants/theme";
import { chipFor, chipWith, gmButton, type ChipSemantic } from "@/constants/design-tokens";
import { resolveLocationLabel } from "@/utils/locationHelpers";
import { AutoGrowingTextInput } from "./AutoGrowingTextInput";
import { EncounterBestiaryPicker } from "./EncounterBestiaryPicker";
import { LocationPickerRow } from "./LocationPickerRow";
import {
  CampaignEncounter,
  CampaignEncounterInput,
  CampaignEncounterMonster,
  CampaignLocation,
  EncounterStatus,
} from "@/services/campaignApi";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

interface CampaignEncountersProps {
  colors: ThemeColors;
  encounters: CampaignEncounter[];
  locations?: CampaignLocation[];
  busy?: boolean;
  onCreateEncounter?: (encounter: CampaignEncounterInput) => void;
  onUpdateEncounter?: (encounterId: string, encounter: CampaignEncounterInput) => void;
  onDeleteEncounter?: (encounterId: string) => void;
  onLaunchEncounter?: (encounterId: string) => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

const STATUS_LABELS: Record<EncounterStatus, string> = {
  planned: "Planejado",
  ready: "Pronto para Combate",
  completed: "Concluído",
};

export function CampaignEncounters({
  colors,
  encounters,
  locations = [],
  busy = false,
  onCreateEncounter,
  onUpdateEncounter,
  onDeleteEncounter,
  onLaunchEncounter,
}: CampaignEncountersProps) {
  const styles = getStyles(colors);
  const [filter, setFilter] = useState<"all" | EncounterStatus>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tactics, setTactics] = useState("");
  const [rewards, setRewards] = useState("");
  const [status, setStatus] = useState<EncounterStatus>("planned");
  const [locationId, setLocationId] = useState<string | null>(null);
  const [monsters, setMonsters] = useState<CampaignEncounterMonster[]>([]);
  const [showForm, setShowForm] = useState(false);

  // Sub-formulário para adicionar monstro
  const [mName, setMName] = useState("");
  const [mCount, setMCount] = useState("1");
  const [mHp, setMHp] = useState("10");
  const [mAc, setMAc] = useState("10");
  const [mInit, setMInit] = useState("0");

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setTactics("");
    setRewards("");
    setStatus("planned");
    setLocationId(null);
    setMonsters([]);
    setMName("");
    setMCount("1");
    setMHp("10");
    setMAc("10");
    setMInit("0");
    setShowForm(false);
  }

  function handleStartEdit(encounter: CampaignEncounter) {
    setEditingId(encounter.id);
    setName(encounter.name);
    setDescription(encounter.description || "");
    setTactics(encounter.tactics || "");
    setRewards(encounter.rewards || "");
    setStatus(encounter.status);
    setLocationId(encounter.locationId ?? null);
    setMonsters(encounter.monstersData || []);
    setShowForm(true);
  }

  function handleAddMonster() {
    const trimmed = mName.trim();
    if (!trimmed) return;
    const count = Math.max(1, parseInt(mCount, 10) || 1);
    const hp = Math.max(1, parseInt(mHp, 10) || 10);
    const ac = Math.max(0, parseInt(mAc, 10) || 10);
    const initiativeBonus = parseInt(mInit, 10) || 0;

    setMonsters((prev) => [
      ...prev,
      { name: trimmed, count, hp, ac, initiativeBonus },
    ]);
    setMName("");
    setMCount("1");
    setMHp("10");
    setMAc("10");
    setMInit("0");
  }

  function handleRemoveMonster(index: number) {
    setMonsters((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit() {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const payload: CampaignEncounterInput = {
      name: trimmedName,
      description: description.trim(),
      tactics: tactics.trim(),
      rewards: rewards.trim(),
      status,
      monstersData: monsters,
      locationId: locationId || null,
    };

    if (editingId && onUpdateEncounter) {
      onUpdateEncounter(editingId, payload);
    } else if (onCreateEncounter) {
      onCreateEncounter(payload);
    }
    resetForm();
  }

  const locationById = new Map(locations.map((loc) => [loc.id, loc]));
  const filtered = encounters.filter((e) => {
    if (filter !== "all" && e.status !== filter) return false;
    if (locationFilter !== "all") {
      const loc = e.locationId ? locationById.get(e.locationId) : undefined;
      if (e.locationId !== locationFilter && loc?.parentId !== locationFilter) {
        return false;
      }
    }
    return true;
  });

  // O status não tem cor própria: o chip resolve fill, ink e filete na paleta
  // ativa. Ex-#4caf50, #9c27b0, #2196f3 eram hex Material sem ink declarado.
  const STATUS_SEMANTIC: Record<EncounterStatus, ChipSemantic> = {
    planned: "info",
    ready: "primary",
    completed: "secondary",
  };
  const statusChip = (st: EncounterStatus) => chipFor(colors, STATUS_SEMANTIC[st]);
  // "Lançar no Combate" é ação, não erro: fill neutro, ink e filete do error.
  const launchChip = chipFor(colors, "error");

  return (
    <View style={styles.container}>
      {/* Barra de Ações & Filtros */}
      <View style={styles.headerRow}>
        <View style={styles.filterGroup}>
          <TouchableOpacity
            onPress={() => setFilter("all")}
            style={[
              styles.filterChip,
              filter === "all" && chipWith(colors, colors.gmAccent),
              webPointer,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === "all" ? chipWith(colors, colors.gmAccent).color : colors.text },
              ]}
            >
              Todos ({encounters.length})
            </Text>
          </TouchableOpacity>
          {(["planned", "ready", "completed"] as EncounterStatus[]).map((st) => {
            const count = encounters.filter((e) => e.status === st).length;
            const active = filter === st;
            return (
              <TouchableOpacity
                key={st}
                onPress={() => setFilter(st)}
                style={[
                  styles.filterChip,
                  active && statusChip(st),
                  webPointer,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? statusChip(st).color : colors.text },
                  ]}
                >
                  {STATUS_LABELS[st]} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {!showForm && onCreateEncounter && (
          <TouchableOpacity
            disabled={busy}
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
            style={[
              styles.createButton,
              gmButton(colors, "solid"),
              { borderWidth: 1 },
              webPointer,
            ]}
          >
            <Ionicons name="add" size={18} color={gmButton(colors, "solid").color} />
            <Text style={[styles.createButtonText, { color: gmButton(colors, "solid").color }]}>Novo Encontro</Text>
          </TouchableOpacity>
        )}
      </View>

      {locations.length > 0 && (
        <View style={[styles.filterGroup, { marginBottom: 4 }]}>
          <TouchableOpacity
            onPress={() => setLocationFilter("all")}
            style={[
              styles.filterChip,
              locationFilter === "all" && chipWith(colors, colors.gmAccent),
              webPointer,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: locationFilter === "all" ? chipWith(colors, colors.gmAccent).color : colors.textSecondary },
              ]}
            >
              Todas as Regiões
            </Text>
          </TouchableOpacity>
          {locations.map((loc) => {
            const active = locationFilter === loc.id;
            const locChip = chipWith(colors, colors.gmAccent);
            return (
              <TouchableOpacity
                key={loc.id}
                onPress={() => setLocationFilter(loc.id)}
                style={[styles.filterChip, active && locChip, webPointer]}
              >
                <Text style={[styles.filterText, { color: active ? locChip.color : colors.text }]}>
                  {loc.kind === "region" ? "🗺️ " : "📍 "}{loc.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Formulário de Criação/Edição */}
      {showForm && (
        <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? "Editar Encontro" : "Criar Novo Encontro de Combate"}
          </Text>

          <TextInput
            placeholder="Nome do Encontro (ex: Emboscada dos Goblins no Desfiladeiro)"
            placeholderTextColor={colors.textSecondary}
            value={name}
            onChangeText={setName}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          <View style={styles.statusRow}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Status:</Text>
            {(["planned", "ready", "completed"] as EncounterStatus[]).map((st) => (
              <TouchableOpacity
                key={st}
                onPress={() => setStatus(st)}
                style={[
                  styles.statusOption,
                  status === st && statusChip(st),
                  webPointer,
                ]}
              >
                <Text style={{ color: status === st ? statusChip(st).color : colors.text, fontSize: 12, fontWeight: "600" }}>
                  {STATUS_LABELS[st]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <AutoGrowingTextInput
            placeholder="Descrição ou contexto narrativo..."
            placeholderTextColor={colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border }]}
          />

          <AutoGrowingTextInput
            placeholder="Táticas e posicionamento do mestre..."
            placeholderTextColor={colors.textSecondary}
            value={tactics}
            onChangeText={setTactics}
            style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border }]}
          />

          <TextInput
            placeholder="Recompensas previstas (XP, Loot, Ouro)..."
            placeholderTextColor={colors.textSecondary}
            value={rewards}
            onChangeText={setRewards}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          <LocationPickerRow
            colors={colors}
            locations={locations}
            selectedLocationId={locationId}
            onSelect={setLocationId}
          />

          {/* Adicionar Monstros ao Encontro */}
          <View style={[styles.monsterSection, { borderColor: colors.border }]}>
            <Text style={[styles.sectionSubtitle, { color: colors.text }]}>
              Monstros / Inimigos do Encontro
            </Text>

            {monsters.length > 0 && (
              <View style={styles.monsterList}>
                {monsters.map((m, idx) => (
                  <View key={idx} style={[styles.monsterChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <Text style={[styles.monsterChipText, { color: colors.text }]}>
                      {m.count}x <Text style={{ fontWeight: "bold" }}>{m.name}</Text> (HP: {m.hp}, CA: {m.ac}, Init: +{m.initiativeBonus})
                    </Text>
                    <TouchableOpacity onPress={() => handleRemoveMonster(idx)} style={webPointer}>
                      <Ionicons name="close-circle" size={18} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <EncounterBestiaryPicker colors={colors} onAdd={(monster) => setMonsters((previous) => [...previous, monster])} />
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Adicionar manualmente</Text>
            <View style={styles.addMonsterRow}>
              <TextInput
                placeholder="Nome (ex: Goblin)"
                placeholderTextColor={colors.textSecondary}
                value={mName}
                onChangeText={setMName}
                style={[styles.inputSmall, { flex: 2, color: colors.text, borderColor: colors.border }]}
              />
              <TextInput
                placeholder="Qtd"
                placeholderTextColor={colors.textSecondary}
                value={mCount}
                onChangeText={setMCount}
                keyboardType="numeric"
                style={[styles.inputSmall, { flex: 1, color: colors.text, borderColor: colors.border }]}
              />
              <TextInput
                placeholder="HP"
                placeholderTextColor={colors.textSecondary}
                value={mHp}
                onChangeText={setMHp}
                keyboardType="numeric"
                style={[styles.inputSmall, { flex: 1, color: colors.text, borderColor: colors.border }]}
              />
              <TextInput
                placeholder="CA"
                placeholderTextColor={colors.textSecondary}
                value={mAc}
                onChangeText={setMAc}
                keyboardType="numeric"
                style={[styles.inputSmall, { flex: 1, color: colors.text, borderColor: colors.border }]}
              />
              <TextInput
                placeholder="Init"
                placeholderTextColor={colors.textSecondary}
                value={mInit}
                onChangeText={setMInit}
                keyboardType="numeric"
                style={[styles.inputSmall, { flex: 1, color: colors.text, borderColor: colors.border }]}
              />
              <TouchableOpacity
                onPress={handleAddMonster}
                style={[styles.addMonsterBtn, gmButton(colors, "solid"), { borderWidth: 1 }, webPointer]}
              >
                <Ionicons name="add" size={16} color={gmButton(colors, "solid").color} />
                <Text style={{ color: gmButton(colors, "solid").color, fontWeight: "600", fontSize: 12 }}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.formButtonRow}>
            <TouchableOpacity
              onPress={resetForm}
              style={[styles.cancelBtn, { borderColor: colors.border }, webPointer]}
            >
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={busy || !name.trim()}
              onPress={handleSubmit}
              style={[
                styles.saveBtn,
                gmButton(colors, !name.trim() || busy ? "disabled" : "solid"),
                webPointer,
              ]}
            >
              <Text
                style={{
                  color: gmButton(colors, !name.trim() || busy ? "disabled" : "solid").color,
                  fontWeight: "bold",
                }}
              >
                {editingId ? "Salvar Alterações" : "Criar Encontro"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Lista de Encontros */}
      {filtered.length === 0 ? (
        <View style={[styles.emptyContainer, { borderColor: colors.border }]}>
          <Ionicons name="flash-outline" size={40} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Nenhum encontro pré-montado encontrado neste filtro.
          </Text>
        </View>
      ) : (
        <View style={styles.cardsGrid}>
          {filtered.map((encounter) => {
            const totalMonsters = (encounter.monstersData || []).reduce((acc, m) => acc + (m.count || 1), 0);
            return (
              <View
                key={encounter.id}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{encounter.name}</Text>
                    <View style={styles.badgeRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          statusChip(encounter.status),
                        ]}
                      >
                        <Text style={[styles.badgeText, { color: statusChip(encounter.status).color }]}>
                          {STATUS_LABELS[encounter.status]}
                        </Text>
                      </View>
                      <View style={[styles.countBadge, { backgroundColor: colors.background, borderColor: colors.border }]}>
                        <Ionicons name="skull-outline" size={12} color={colors.textSecondary} />
                        <Text style={{ fontSize: 11, color: colors.textSecondary, marginLeft: 4 }}>
                          {totalMonsters} combatente(s)
                        </Text>
                      </View>
                      {(() => {
                        const locLabel = resolveLocationLabel(encounter.locationId, locations);
                        if (!locLabel) return null;
                        const locChip = chipWith(colors, colors.gmAccent);
                        return (
                          <View style={[styles.countBadge, locChip]}>
                            <Ionicons name="location-outline" size={12} color={locChip.color} />
                            <Text style={{ fontSize: 11, color: locChip.color, marginLeft: 4, fontWeight: "600" }}>
                              {locLabel}
                            </Text>
                          </View>
                        );
                      })()}
                    </View>
                  </View>
                </View>

                {!!encounter.description && (
                  <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
                    {encounter.description}
                  </Text>
                )}

                {!!encounter.tactics && (
                  <View style={[styles.metaSection, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <Text style={[styles.metaTitle, { color: colors.info || colors.primary }]}>
                      🧠 Táticas de Combate:
                    </Text>
                    <Text style={[styles.metaBody, { color: colors.text }]}>{encounter.tactics}</Text>
                  </View>
                )}

                {/* Monstros do Encontro */}
                {encounter.monstersData && encounter.monstersData.length > 0 && (
                  <View style={styles.monstersDisplay}>
                    <Text style={[styles.monstersDisplayTitle, { color: colors.textSecondary }]}>
                      Inimigos Preparados:
                    </Text>
                    <View style={styles.monsterChipsWrap}>
                      {encounter.monstersData.map((m, mIdx) => (
                        <View
                          key={mIdx}
                          style={[styles.monsterTag, { backgroundColor: colors.background, borderColor: colors.border }]}
                        >
                          <Text style={{ fontSize: 12, color: colors.text, fontWeight: "600" }}>
                            {m.count}x {m.name}
                          </Text>
                          <Text style={{ fontSize: 10, color: colors.textSecondary }}>
                            HP {m.hp} • CA {m.ac} • +{m.initiativeBonus || 0} init
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {!!encounter.rewards && (
                  <View style={styles.rewardRow}>
                    <Ionicons name="trophy-outline" size={14} color={colors.gold} />
                    <Text style={[styles.rewardText, { color: colors.text }]}>
                      {encounter.rewards}
                    </Text>
                  </View>
                )}

                {/* Ações do Mestre */}
                <View style={styles.cardActions}>
                  {onLaunchEncounter && (
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => onLaunchEncounter(encounter.id)}
                      style={[
                        styles.launchButton,
                        launchChip,
                        webPointer,
                      ]}
                    >
                      <Ionicons name="flash-outline" size={16} color={launchChip.color} />
                      <Text style={[styles.launchButtonText, { color: launchChip.color }]}>Lançar no Combate</Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.secondaryActions}>
                    {onUpdateEncounter && (
                      <TouchableOpacity
                        disabled={busy}
                        onPress={() => handleStartEdit(encounter)}
                        style={[styles.iconBtn, { borderColor: colors.border }, webPointer]}
                      >
                        <Ionicons name="pencil-outline" size={16} color={colors.gmAccent} />
                      </TouchableOpacity>
                    )}
                    {onDeleteEncounter && (
                      <TouchableOpacity
                        disabled={busy}
                        onPress={() => onDeleteEncounter(encounter.id)}
                        style={[styles.iconBtn, { borderColor: colors.border }, webPointer]}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// As styles destes painéis precisam da paleta ativa: o fill e o filete nunca são
// literais, vêm de colors.
const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  headerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  filterGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "600",
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: colors.onPrimary,
    fontWeight: "bold",
    fontSize: 13,
  },
  formCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  textArea: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  statusOption: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
  },
  monsterSection: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: "bold",
  },
  monsterList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  monsterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  monsterChipText: {
    fontSize: 12,
  },
  addMonsterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    alignItems: "center",
  },
  inputSmall: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    minWidth: 0,
  },
  addMonsterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  formButtonRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 12,
    borderStyle: "dashed",
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
  cardsGrid: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  metaSection: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  metaTitle: {
    fontSize: 12,
    fontWeight: "bold",
  },
  metaBody: {
    fontSize: 12,
    lineHeight: 16,
  },
  monstersDisplay: {
    gap: 6,
  },
  monstersDisplayTitle: {
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  monsterChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  monsterTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 2,
  },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rewardText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    marginTop: 4,
  },
  launchButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  launchButtonText: {
    fontWeight: "bold",
    fontSize: 13,
  },
  secondaryActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
});
