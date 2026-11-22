import { ThemeColors } from "@/constants/theme";
import { chipFor, chipWith, type ChipSemantic } from "@/constants/design-tokens";
import { campaignAccentColor, campaignButtonStyle } from "@/utils/campaignTheme";
import { resolveLocationLabel } from "@/utils/locationHelpers";
import { AutoGrowingTextInput } from "./AutoGrowingTextInput";
import { LocationPickerRow } from "./LocationPickerRow";
import {
  CampaignLocation,
  CampaignMember,
  CampaignNpc,
  CampaignNpcInput,
  NpcAttitude,
  NpcVisibility,
} from "@/services/campaignApi";
import {
  canSaveNpcVisibility,
  formatSelectedPlayersLabel,
  normalizeNpcVisibilityPayload,
  playerMembersFromCampaign,
  toggleMemberSelection,
} from "@/utils/npcVisibility";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

interface CampaignNpcListProps {
  colors: ThemeColors;
  npcs: CampaignNpc[];
  members?: CampaignMember[];
  locations?: CampaignLocation[];
  isGm: boolean;
  busy?: boolean;
  onCreateNpc?: (npc: CampaignNpcInput) => void;
  onUpdateNpc?: (npcId: string, npc: CampaignNpcInput) => void;
  onDeleteNpc?: (npcId: string) => void;
  renderBestiaryLink?: (npc: CampaignNpc) => React.ReactNode;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

const ATTITUDE_LABELS: Record<NpcAttitude, string> = {
  friendly: "Aliado",
  neutral: "Neutro",
  hostile: "Hostil",
  unknown: "Incógnito",
};

export function CampaignNpcList({
  colors,
  npcs,
  members,
  locations = [],
  isGm,
  busy = false,
  onCreateNpc,
  onUpdateNpc,
  onDeleteNpc,
  renderBestiaryLink,
}: CampaignNpcListProps) {
  const styles = getStyles(colors);
  const [attitudeFilter, setAttitudeFilter] = useState<"all" | NpcAttitude>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [attitude, setAttitude] = useState<NpcAttitude>("neutral");
  const [description, setDescription] = useState("");
  const [gmNotes, setGmNotes] = useState("");
  const [combatData, setCombatData] = useState<CampaignNpcInput["combatData"]>(null);
  const [visibility, setVisibility] = useState<NpcVisibility>("party");
  const [visibleToMemberIds, setVisibleToMemberIds] = useState<string[]>([]);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const playerMembers = playerMembersFromCampaign(members);

  function resetForm() {
    setEditingId(null);
    setName("");
    setRole("");
    setAttitude("neutral");
    setDescription("");
    setGmNotes("");
    setCombatData(null);
    setVisibility("party");
    setVisibleToMemberIds([]);
    setLocationId(null);
    setShowForm(false);
  }

  function handleStartEdit(npc: CampaignNpc) {
    setEditingId(npc.id);
    setName(npc.name);
    setRole(npc.role || "");
    setAttitude(npc.attitude);
    setDescription(npc.description || "");
    setGmNotes(npc.gmNotes || "");
    setCombatData(npc.combatData);
    setVisibility(npc.visibility);
    setVisibleToMemberIds(npc.visibility === "selected" ? (npc.visibleToMemberIds || []) : []);
    setLocationId(npc.locationId ?? null);
    setShowForm(true);
  }

  function handleQuickReveal(npc: CampaignNpc) {
    if (!onUpdateNpc) return;
    onUpdateNpc(npc.id, {
      name: npc.name,
      role: npc.role,
      attitude: npc.attitude,
      description: npc.description,
      gmNotes: npc.gmNotes,
      combatData: npc.combatData,
      visibility: "party",
      visibleToMemberIds: [],
      locationId: npc.locationId ?? null,
    });
  }

  function handleSubmit() {
    const trimmedName = name.trim();
    if (!trimmedName || !canSaveNpcVisibility(visibility, visibleToMemberIds)) return;

    const payload: CampaignNpcInput = {
      name: trimmedName,
      role: role.trim(),
      attitude,
      description: description.trim(),
      gmNotes: gmNotes.trim(),
      combatData,
      visibility,
      visibleToMemberIds: normalizeNpcVisibilityPayload(visibility, visibleToMemberIds),
      locationId: locationId || null,
    };

    if (editingId && onUpdateNpc) {
      onUpdateNpc(editingId, payload);
    } else if (onCreateNpc) {
      onCreateNpc(payload);
    }
    resetForm();
  }

  const filtered = npcs.filter((npc) => {
    if (attitudeFilter !== "all" && npc.attitude !== attitudeFilter) return false;
    return true;
  });

  // Atitude não tem cor própria: o chip resolve fill, ink e filete na paleta
  // ativa. Ex-#4caf50, #f44336, #9c27b0, #ff9800 eram hex Material sem ink.
  const ATTITUDE_SEMANTIC: Record<NpcAttitude, ChipSemantic> = {
    friendly: "success",
    neutral: "info",
    hostile: "error",
    unknown: "warning",
  };
  const attitudeChip = (att: NpcAttitude) => chipFor(colors, ATTITUDE_SEMANTIC[att]);
  // Caixa de segredo do mestre: fill neutro do chip, filete e tinta do error.
  // rgba(229,57,53,0.06) era transparência, e o design exige 100 % de opacidade.
  const secretChip = chipWith(colors, colors.error);

  return (
    <View style={styles.container}>
      {/* Header & Filtros */}
      <View style={styles.headerRow}>
        <View style={styles.filterGroup}>
          <TouchableOpacity
            onPress={() => setAttitudeFilter("all")}
            style={[
              styles.filterChip,
              attitudeFilter === "all" && chipWith(colors, campaignAccentColor(colors, isGm)),
              webPointer,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: attitudeFilter === "all" ? chipWith(colors, campaignAccentColor(colors, isGm)).color : colors.text },
              ]}
            >
              Todos ({npcs.length})
            </Text>
          </TouchableOpacity>
          {(["friendly", "neutral", "hostile", "unknown"] as NpcAttitude[]).map((att) => {
            const count = npcs.filter((n) => n.attitude === att).length;
            const active = attitudeFilter === att;
            return (
              <TouchableOpacity
                key={att}
                onPress={() => setAttitudeFilter(att)}
                style={[
                  styles.filterChip,
                  active && attitudeChip(att),
                  webPointer,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? attitudeChip(att).color : colors.text },
                  ]}
                >
                  {ATTITUDE_LABELS[att]} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isGm && !showForm && onCreateNpc && (
          <TouchableOpacity
            disabled={busy}
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
            style={[styles.createButton, campaignButtonStyle(colors, isGm, "solid"), { borderWidth: 1 }, webPointer]}
          >
            <Ionicons name="person-add-outline" size={16} color={campaignButtonStyle(colors, isGm, "solid").color} />
            <Text style={[styles.createButtonText, { color: campaignButtonStyle(colors, isGm, "solid").color }]}>Novo NPC</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Formulário (GM apenas) */}
      {isGm && showForm && (
        <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? "Editar NPC" : "Cadastrar Novo Personagem do Mundo"}
          </Text>

          <TextInput
            placeholder="Nome do NPC (ex: Brumo, o Taberneiro)"
            placeholderTextColor={colors.textSecondary}
            value={name}
            onChangeText={setName}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          <TextInput
            placeholder="Papel / Título (ex: Dono da Taverna do Javali, Capitão da Guarda)"
            placeholderTextColor={colors.textSecondary}
            value={role}
            onChangeText={setRole}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          {/* Atitude */}
          <View style={styles.optionRow}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Atitude:</Text>
            {(["friendly", "neutral", "hostile", "unknown"] as NpcAttitude[]).map((att) => (
              <TouchableOpacity
                key={att}
                onPress={() => setAttitude(att)}
                style={[
                  styles.optionChip,
                  attitude === att && attitudeChip(att),
                  webPointer,
                ]}
              >
                <Text style={{ color: attitude === att ? attitudeChip(att).color : colors.text, fontSize: 12, fontWeight: "600" }}>
                  {ATTITUDE_LABELS[att]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Visibilidade */}
          <View style={styles.optionRow}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Visibilidade:</Text>
            <TouchableOpacity
              onPress={() => setVisibility("party")}
              style={[
                styles.optionChip,
                visibility === "party" && chipFor(colors, "info"),
                webPointer,
              ]}
            >
              <Text style={{ color: visibility === "party" ? chipFor(colors, "info").color : colors.text, fontSize: 12, fontWeight: "600" }}>
                👁️ Conhecido pela Party
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setVisibility("selected")}
              style={[
                styles.optionChip,
                visibility === "selected" && chipFor(colors, "warning"),
                webPointer,
              ]}
            >
              <Text style={{ color: visibility === "selected" ? chipFor(colors, "warning").color : colors.text, fontSize: 12, fontWeight: "600" }}>
                🎯 Jogadores Específicos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setVisibility("gm")}
              style={[
                styles.optionChip,
                visibility === "gm" && chipFor(colors, "error"),
                webPointer,
              ]}
            >
              <Text style={{ color: visibility === "gm" ? chipFor(colors, "error").color : colors.text, fontSize: 12, fontWeight: "600" }}>
                🔒 Segredo do Mestre
              </Text>
            </TouchableOpacity>
          </View>

          {visibility === "selected" && (
            <View style={[styles.playerPickerBox, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Visível apenas para:
              </Text>
              {playerMembers.length === 0 ? (
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Nenhum jogador entrou na campanha ainda.
                </Text>
              ) : (
                <View style={styles.optionRow}>
                  {playerMembers.map((member) => {
                    const checked = visibleToMemberIds.includes(member.id);
                    const selectedChip = chipFor(colors, "info");
                    return (
                      <TouchableOpacity
                        key={member.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        onPress={() =>
                          setVisibleToMemberIds((prev) =>
                            toggleMemberSelection(prev, member.id),
                          )
                        }
                        style={[
                          styles.optionChip,
                          checked && selectedChip,
                          webPointer,
                        ]}
                      >
                        <Text
                          style={{
                            color: checked ? selectedChip.color : colors.text,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {checked ? `✓ ${member.name}` : member.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
              {!canSaveNpcVisibility(visibility, visibleToMemberIds) && playerMembers.length > 0 && (
                <Text style={{ color: colors.error, fontSize: 12 }}>
                  Selecione ao menos 1 jogador para salvar.
                </Text>
              )}
            </View>
          )}

          <AutoGrowingTextInput
            placeholder="Aparência e informações conhecidas..."
            placeholderTextColor={colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border }]}
          />

          <AutoGrowingTextInput
            placeholder="Segredos, fraquezas e notas do mestre (nunca reveladas aos jogadores)..."
            placeholderTextColor={colors.textSecondary}
            value={gmNotes}
            onChangeText={setGmNotes}
            style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border }]}
          />

          <LocationPickerRow
            colors={colors}
            locations={locations}
            selectedLocationId={locationId}
            onSelect={setLocationId}
          />

          <View style={styles.formButtonRow}>
            <TouchableOpacity
              onPress={resetForm}
              style={[styles.cancelBtn, { borderColor: colors.border }, webPointer]}
            >
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={busy || !name.trim() || !canSaveNpcVisibility(visibility, visibleToMemberIds)}
              onPress={handleSubmit}
              style={[
                styles.saveBtn,
                campaignButtonStyle(
                  colors,
                  isGm,
                  !name.trim() || busy || !canSaveNpcVisibility(visibility, visibleToMemberIds)
                    ? "disabled"
                    : "solid",
                ),
                webPointer,
              ]}
            >
              <Text
                style={{
                  color: campaignButtonStyle(
                    colors,
                    isGm,
                    !name.trim() || busy || !canSaveNpcVisibility(visibility, visibleToMemberIds)
                      ? "disabled"
                      : "solid",
                  ).color,
                  fontWeight: "bold",
                }}
              >
                {editingId ? "Salvar Alterações" : "Salvar NPC"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Lista de NPCs */}
      {filtered.length === 0 ? (
        <View style={[styles.emptyContainer, { borderColor: colors.border }]}>
          <Ionicons name="people-outline" size={40} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Nenhum personagem registrado nesta categoria.
          </Text>
        </View>
      ) : (
        <View style={styles.cardsGrid}>
          {filtered.map((npc) => (
            <View
              key={npc.id}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{npc.name}</Text>
                  {!!npc.role && (
                    <Text style={[styles.cardRole, { color: campaignAccentColor(colors, isGm) }]}>{npc.role}</Text>
                  )}
                  {(() => {
                    const locLabel = resolveLocationLabel(npc.locationId, locations);
                    return locLabel ? (
                      <Text style={[styles.cardRole, { color: colors.textSecondary }]}>
                        📍 {locLabel}
                      </Text>
                    ) : null;
                  })()}
                </View>
                <View style={styles.badgesCol}>
                  <View
                    style={[
                      styles.attitudeBadge,
                      attitudeChip(npc.attitude),
                    ]}
                  >
                    <Text style={[styles.attitudeBadgeText, { color: attitudeChip(npc.attitude).color }]}>
                      {ATTITUDE_LABELS[npc.attitude]}
                    </Text>
                  </View>
                  {isGm ? (
                    <View
                      style={[
                        styles.visibilityBadge,
                        npc.visibility === "party"
                          ? chipFor(colors, "success")
                          : npc.visibility === "selected"
                            ? chipFor(colors, "info")
                            : chipFor(colors, "secondary"),
                      ]}
                    >
                      <Text
                        style={[
                          styles.visibilityBadgeText,
                          {
                            color:
                              npc.visibility === "party"
                                ? chipFor(colors, "success").color
                                : npc.visibility === "selected"
                                  ? chipFor(colors, "info").color
                                  : chipFor(colors, "secondary").color,
                          },
                        ]}
                      >
                        {npc.visibility === "party"
                          ? "👁️ Party"
                          : npc.visibility === "selected"
                            ? `🎯 ${formatSelectedPlayersLabel(npc.visibleToMemberIds, members)}`
                            : "🔒 GM"}
                      </Text>
                    </View>
                  ) : (
                    npc.visibility === "selected" && (
                      <View style={[styles.visibilityBadge, chipFor(colors, "secondary")]}>
                        <Text
                          style={[
                            styles.visibilityBadgeText,
                            { color: chipFor(colors, "secondary").color },
                          ]}
                        >
                          🔒 Visível para você
                        </Text>
                      </View>
                    )
                  )}
                </View>
              </View>

              {!!npc.description && (
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                  {npc.description}
                </Text>
              )}

              {/* Notas Confidenciais do GM */}
              {isGm && !!npc.gmNotes && (
                <View style={[styles.secretBox, secretChip]}>
                  <View style={styles.secretHeader}>
                    <Ionicons name="lock-closed" size={12} color={secretChip.color} />
                    <Text style={[styles.secretTitle, { color: secretChip.color }]}>
                      Segredos do Mestre:
                    </Text>
                  </View>
                  <Text style={[styles.secretBody, { color: colors.text }]}>{npc.gmNotes}</Text>
                </View>
              )}

              {/* Ações (GM apenas) */}
              {isGm && renderBestiaryLink?.(npc)}
              {isGm && (
                <View style={styles.cardActions}>
                  {npc.visibility !== "party" && onUpdateNpc && (
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => handleQuickReveal(npc)}
                      style={[styles.revealBtn, { borderColor: campaignAccentColor(colors, isGm) }, webPointer]}
                    >
                      <Ionicons name="eye-outline" size={14} color={campaignAccentColor(colors, isGm)} />
                      <Text style={[styles.revealBtnText, { color: campaignAccentColor(colors, isGm) }]}>
                        Revelar para a Party
                      </Text>
                    </TouchableOpacity>
                  )}

                  <View style={{ flex: 1 }} />

                  <View style={styles.actionButtons}>
                    {onUpdateNpc && (
                      <TouchableOpacity
                        disabled={busy}
                        onPress={() => handleStartEdit(npc)}
                        style={[styles.iconBtn, { borderColor: colors.border }, webPointer]}
                      >
                        <Ionicons name="pencil-outline" size={16} color={campaignAccentColor(colors, isGm)} />
                      </TouchableOpacity>
                    )}
                    {onDeleteNpc && (
                      <TouchableOpacity
                        disabled={busy}
                        onPress={() => onDeleteNpc(npc.id)}
                        style={[styles.iconBtn, { borderColor: colors.border }, webPointer]}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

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
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  optionChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
  },
  playerPickerBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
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
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  cardRole: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  badgesCol: {
    alignItems: "flex-end",
    gap: 4,
  },
  attitudeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  attitudeBadgeText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  visibilityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  visibilityBadgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  secretBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    marginTop: 4,
  },
  secretHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  secretTitle: {
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  secretBody: {
    fontSize: 12,
    lineHeight: 16,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    marginTop: 4,
  },
  revealBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  revealBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
});
