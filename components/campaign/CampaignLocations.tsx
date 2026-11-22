import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { chipFor, chipWith, RADIUS, SPACE, TYPE } from "@/constants/design-tokens";
import { ThemeColors } from "@/constants/theme";
import {
  CampaignEncounter,
  CampaignLocation,
  CampaignLocationInput,
  CampaignMember,
  CampaignNpc,
  CampaignQuest,
  CampaignSession,
  LocationKind,
  LocationVisibility,
} from "@/services/campaignApi";
import { toPickerDataUri, validateAvatarUrl } from "@/utils/avatarImage";
import { campaignAccentColor, campaignButtonStyle } from "@/utils/campaignTheme";
import { countLocationLinks, parentRegionOptions } from "@/utils/locationHelpers";
import {
  canSaveNpcVisibility,
  formatSelectedPlayersLabel,
  normalizeNpcVisibilityPayload,
  playerMembersFromCampaign,
  toggleMemberSelection,
} from "@/utils/npcVisibility";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AutoGrowingTextInput } from "./AutoGrowingTextInput";

interface CampaignLocationsProps {
  colors: ThemeColors;
  locations: CampaignLocation[];
  members?: CampaignMember[];
  sessions?: CampaignSession[];
  encounters?: CampaignEncounter[];
  npcs?: CampaignNpc[];
  quests?: CampaignQuest[];
  isGm: boolean;
  busy?: boolean;
  onCreateLocation?: (location: CampaignLocationInput) => void;
  onUpdateLocation?: (locationId: string, location: CampaignLocationInput) => void;
  onDeleteLocation?: (locationId: string) => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

const KIND_LABELS: Record<LocationKind, string> = {
  region: "Região",
  location: "Localidade",
};

export function CampaignLocations({
  colors,
  locations,
  members,
  sessions,
  encounters,
  npcs,
  quests,
  isGm,
  busy = false,
  onCreateLocation,
  onUpdateLocation,
  onDeleteLocation,
}: CampaignLocationsProps) {
  const styles = getStyles(colors);
  const accent = campaignAccentColor(colors, isGm);
  const activeChip = chipWith(colors, accent);
  const neutralChip = { backgroundColor: colors.surface, borderColor: colors.border };
  const primaryChip = chipFor(colors, "primary");
  const infoChip = chipFor(colors, "info");
  const warningChip = chipFor(colors, "warning");
  const secondaryChip = chipFor(colors, "secondary");
  const primaryBtn = campaignButtonStyle(colors, isGm, "solid");

  const [kindFilter, setKindFilter] = useState<"all" | LocationKind>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<LocationKind>("region");
  const [parentId, setParentId] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [gmNotes, setGmNotes] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageError, setImageError] = useState("");
  const [visibility, setVisibility] = useState<LocationVisibility>("gm");
  const [visibleToMemberIds, setVisibleToMemberIds] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<{ uri: string; title: string } | null>(null);

  const playerMembers = playerMembersFromCampaign(members);
  const regionChoices = parentRegionOptions(locations, editingId);
  const locationById = new Map(locations.map((item) => [item.id, item]));

  function resetForm() {
    setEditingId(null);
    setName("");
    setKind("region");
    setParentId(null);
    setDescription("");
    setGmNotes("");
    setImage(null);
    setImageUrlInput("");
    setImageError("");
    setVisibility("gm");
    setVisibleToMemberIds([]);
    setShowForm(false);
  }

  function handleStartEdit(loc: CampaignLocation) {
    setEditingId(loc.id);
    setName(loc.name);
    setKind(loc.kind);
    setParentId(loc.parentId ?? null);
    setDescription(loc.description || "");
    setGmNotes(loc.gmNotes || "");
    setImage(loc.image ?? null);
    setImageUrlInput(loc.image && /^https?:\/\//i.test(loc.image) ? loc.image : "");
    setImageError("");
    setVisibility(loc.visibility);
    setVisibleToMemberIds(loc.visibleToMemberIds || []);
    setShowForm(true);
  }

  async function handlePickImage() {
    setImageError("");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const uri = toPickerDataUri(result.assets[0]);
    if (uri) {
      setImage(uri);
      setImageUrlInput("");
    }
  }

  function handleApplyImageUrl() {
    const validated = validateAvatarUrl(imageUrlInput);
    if (validated === null) {
      setImageError("Informe uma URL http:// ou https:// válida.");
      return;
    }
    setImageError("");
    setImage(validated || null);
  }

  function handleSubmit() {
    const trimmedName = name.trim();
    if (!trimmedName || !canSaveNpcVisibility(visibility, visibleToMemberIds)) return;

    const payload: CampaignLocationInput = {
      name: trimmedName,
      kind,
      parentId: parentId || null,
      description: description.trim(),
      gmNotes: gmNotes.trim(),
      image: image || null,
      visibility,
      visibleToMemberIds: normalizeNpcVisibilityPayload(visibility, visibleToMemberIds),
    };

    if (editingId && onUpdateLocation) {
      onUpdateLocation(editingId, payload);
    } else if (onCreateLocation) {
      onCreateLocation(payload);
    }
    resetForm();
  }

  const filtered = locations.filter((loc) =>
    kindFilter === "all" ? true : loc.kind === kindFilter,
  );

  const canSave =
    Boolean(name.trim()) &&
    canSaveNpcVisibility(visibility, visibleToMemberIds) &&
    !busy;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.filterRow}>
          {(["all", "region", "location"] as const).map((item) => {
            const active = kindFilter === item;
            const count =
              item === "all"
                ? locations.length
                : locations.filter((loc) => loc.kind === item).length;
            const label =
              item === "all"
                ? `Todos (${count})`
                : `${KIND_LABELS[item]} (${count})`;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setKindFilter(item)}
                style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? activeChip.color : colors.textSecondary },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isGm && (
          <TouchableOpacity
            onPress={() => {
              if (showForm) resetForm();
              else setShowForm(true);
            }}
            style={[
              styles.addBtn,
              {
                backgroundColor: showForm ? colors.surface : primaryBtn.backgroundColor,
                borderColor: showForm ? colors.border : primaryBtn.borderColor,
              },
              webPointer,
            ]}
          >
            <Ionicons
              name={showForm ? "close" : "add"}
              size={16}
              color={showForm ? colors.text : primaryBtn.color}
            />
            <Text
              style={[
                styles.addBtnText,
                { color: showForm ? colors.text : primaryBtn.color },
              ]}
            >
              {showForm ? "Cancelar" : "Nova Região / Local"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {isGm && showForm && (
        <View style={[styles.formCard, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? "Editar Região / Localidade" : "Nova Região / Localidade"}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tipo</Text>
            <View style={styles.filterRow}>
              {(["region", "location"] as LocationKind[]).map((k) => {
                const active = kind === k;
                return (
                  <TouchableOpacity
                    key={k}
                    onPress={() => setKind(k)}
                    style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                  >
                    <Ionicons
                      name={k === "region" ? "map-outline" : "location-outline"}
                      size={13}
                      color={active ? activeChip.color : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? activeChip.color : colors.text },
                      ]}
                    >
                      {KIND_LABELS[k]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nome</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Costa de Terug, Taverna do Porto..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            />
          </View>

          {regionChoices.length > 0 && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Região pai (opcional)
              </Text>
              <View style={styles.filterRow}>
                <TouchableOpacity
                  onPress={() => setParentId(null)}
                  style={[styles.chip, !parentId ? activeChip : neutralChip, webPointer]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: !parentId ? activeChip.color : colors.textSecondary },
                    ]}
                  >
                    Nenhuma
                  </Text>
                </TouchableOpacity>
                {regionChoices.map((reg) => {
                  const active = parentId === reg.id;
                  return (
                    <TouchableOpacity
                      key={reg.id}
                      onPress={() => setParentId(reg.id)}
                      style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? activeChip.color : colors.text },
                        ]}
                      >
                        {reg.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Descrição (visível aos jogadores autorizados)
            </Text>
            <AutoGrowingTextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Clima, arquitetura, pontos de interesse..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Notas Secretas do Mestre
            </Text>
            <AutoGrowingTextInput
              value={gmNotes}
              onChangeText={setGmNotes}
              placeholder="Armadilhas, segredos, encontros planejados..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Mapa ou Imagem da Localidade
            </Text>
            <View style={styles.imageControlsRow}>
              <TouchableOpacity
                onPress={handlePickImage}
                style={[styles.chip, secondaryChip, webPointer]}
              >
                <Ionicons name="images-outline" size={14} color={secondaryChip.color} />
                <Text style={[styles.chipText, { color: secondaryChip.color }]}>
                  Escolher da Galeria
                </Text>
              </TouchableOpacity>
              {image && (
                <TouchableOpacity
                  onPress={() => {
                    setImage(null);
                    setImageUrlInput("");
                    setImageError("");
                  }}
                  style={[styles.chip, chipFor(colors, "error"), webPointer]}
                >
                  <Ionicons name="trash-outline" size={14} color={chipFor(colors, "error").color} />
                  <Text style={[styles.chipText, { color: chipFor(colors, "error").color }]}>
                    Remover Imagem
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.urlRow}>
              <TextInput
                value={imageUrlInput}
                onChangeText={setImageUrlInput}
                placeholder="Ou cole uma URL https://..."
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                style={[
                  styles.input,
                  styles.urlInput,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              />
              <TouchableOpacity
                onPress={handleApplyImageUrl}
                style={[styles.chip, infoChip, webPointer]}
              >
                <Text style={[styles.chipText, { color: infoChip.color }]}>Aplicar</Text>
              </TouchableOpacity>
            </View>
            {!!imageError && (
              <Text style={[styles.errorText, { color: colors.error }]}>{imageError}</Text>
            )}

            {image && (
              <TouchableOpacity
                onPress={() => setLightbox({ uri: image, title: name.trim() || "Prévia do local" })}
                style={[styles.previewWrap, { borderColor: colors.border }]}
              >
                <Image source={{ uri: image }} style={styles.previewImage} resizeMode="cover" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Visibilidade</Text>
            <View style={styles.filterRow}>
              {([
                { key: "gm", label: "Apenas Mestre" },
                { key: "party", label: "Visível para Todos" },
                { key: "selected", label: "Jogadores Específicos" },
              ] as const).map((opt) => {
                const active = visibility === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setVisibility(opt.key)}
                    style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? activeChip.color : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {visibility === "selected" && (
              <View style={[styles.selectedBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                {playerMembers.length === 0 ? (
                  <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                    Nenhum jogador entrou na campanha ainda.
                  </Text>
                ) : (
                  <View style={styles.filterRow}>
                    {playerMembers.map((member) => {
                      const active = visibleToMemberIds.includes(member.id);
                      return (
                        <TouchableOpacity
                          key={member.id}
                          onPress={() =>
                            setVisibleToMemberIds((prev) => toggleMemberSelection(prev, member.id))
                          }
                          style={[styles.chip, active ? primaryChip : neutralChip, webPointer]}
                        >
                          <Ionicons
                            name={active ? "checkbox-outline" : "square-outline"}
                            size={13}
                            color={active ? primaryChip.color : colors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? primaryChip.color : colors.text },
                            ]}
                          >
                            {member.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </View>

          <TouchableOpacity
            disabled={!canSave}
            onPress={handleSubmit}
            style={[
              styles.saveBtn,
              {
                backgroundColor: canSave ? primaryBtn.backgroundColor : colors.border,
                borderColor: canSave ? primaryBtn.borderColor : colors.border,
              },
              webPointer,
            ]}
          >
            <Text
              style={[
                styles.saveBtnText,
                { color: canSave ? primaryBtn.color : colors.textSecondary },
              ]}
            >
              {editingId ? "Salvar Alterações" : "Criar Região / Localidade"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {filtered.length === 0 ? (
        <View style={[styles.emptyBox, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
          <Ionicons name="map-outline" size={28} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Nenhuma região ou localidade registrada
          </Text>
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            {isGm
              ? "Crie regiões, cidades e masmorras para vincular sessões, encontros e NPCs."
              : "Quando o mestre revelar regiões ou localidades para você, elas aparecerão aqui."}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((loc) => {
            const parent = loc.parentId ? locationById.get(loc.parentId) : undefined;
            const counts = countLocationLinks(loc.id, {
              sessions,
              encounters,
              npcs,
              quests,
            });
            const visChip =
              loc.visibility === "party"
                ? primaryChip
                : loc.visibility === "selected"
                  ? infoChip
                  : warningChip;
            const visLabel = isGm
              ? loc.visibility === "party"
                ? "Todos"
                : loc.visibility === "selected"
                  ? formatSelectedPlayersLabel(loc.visibleToMemberIds, members)
                  : "Só Mestre"
              : loc.visibility === "selected"
                ? "🔒 Visível para você"
                : "Visível ao Grupo";

            return (
              <View
                key={loc.id}
                style={[styles.card, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleWrap}>
                    <View style={styles.badgesRow}>
                      <View style={[styles.badge, loc.kind === "region" ? secondaryChip : neutralChip]}>
                        <Ionicons
                          name={loc.kind === "region" ? "map-outline" : "location-outline"}
                          size={12}
                          color={loc.kind === "region" ? secondaryChip.color : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.badgeText,
                            { color: loc.kind === "region" ? secondaryChip.color : colors.textSecondary },
                          ]}
                        >
                          {KIND_LABELS[loc.kind]}
                        </Text>
                      </View>
                      {parent && (
                        <View style={[styles.badge, neutralChip]}>
                          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                            em {parent.name}
                          </Text>
                        </View>
                      )}
                      {(isGm || loc.visibility === "selected") && (
                        <View style={[styles.badge, visChip]}>
                          <Text style={[styles.badgeText, { color: visChip.color }]}>
                            {visLabel}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{loc.name}</Text>
                  </View>

                  {isGm && (
                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        onPress={() => handleStartEdit(loc)}
                        style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.surface }, webPointer]}
                      >
                        <Ionicons name="pencil-outline" size={16} color={colors.text} />
                      </TouchableOpacity>
                      {onDeleteLocation && (
                        <TouchableOpacity
                          onPress={() => onDeleteLocation(loc.id)}
                          style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.surface }, webPointer]}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>

                {!!loc.image && (
                  <TouchableOpacity
                    onPress={() => setLightbox({ uri: loc.image!, title: loc.name })}
                    style={[styles.imageCardWrap, { borderColor: colors.border }, webPointer]}
                  >
                    <Image source={{ uri: loc.image }} style={styles.cardImage} resizeMode="cover" />
                    <View style={[styles.zoomPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Ionicons name="expand-outline" size={12} color={colors.text} />
                      <Text style={[styles.badgeText, { color: colors.text }]}>Ampliar</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {!!loc.description && (
                  <Text style={[styles.bodyText, { color: colors.text }]}>{loc.description}</Text>
                )}

                {isGm && !!loc.gmNotes && (
                  <View style={[styles.gmBox, { borderColor: warningChip.borderColor, backgroundColor: colors.surface }]}>
                    <Text style={[styles.gmLabel, { color: warningChip.color }]}>
                      Notas do Mestre
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.text }]}>{loc.gmNotes}</Text>
                  </View>
                )}

                {counts.total > 0 && (
                  <View style={styles.linksRow}>
                    {counts.sessions > 0 && (
                      <Text style={[styles.linkStat, { color: colors.textSecondary }]}>
                        {counts.sessions} {counts.sessions === 1 ? "sessão" : "sessões"}
                      </Text>
                    )}
                    {counts.encounters > 0 && (
                      <Text style={[styles.linkStat, { color: colors.textSecondary }]}>
                        {counts.encounters} {counts.encounters === 1 ? "encontro" : "encontros"}
                      </Text>
                    )}
                    {counts.npcs > 0 && (
                      <Text style={[styles.linkStat, { color: colors.textSecondary }]}>
                        {counts.npcs} {counts.npcs === 1 ? "NPC" : "NPCs"}
                      </Text>
                    )}
                    {counts.quests > 0 && (
                      <Text style={[styles.linkStat, { color: colors.textSecondary }]}>
                        {counts.quests} {counts.quests === 1 ? "missão" : "missões"}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      <ImageLightboxModal
        visible={Boolean(lightbox)}
        source={lightbox ? { uri: lightbox.uri } : undefined}
        title={lightbox?.title}
        colors={colors}
        onClose={() => setLightbox(null)}
      />
    </View>
  );
}

const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { gap: SPACE.md },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: SPACE.sm,
    },
    filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    chipText: { fontSize: 12, fontWeight: "600" },
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    addBtnText: { fontSize: 13, fontWeight: "700" },
    formCard: {
      padding: SPACE.md,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: SPACE.md,
    },
    formTitle: { fontSize: TYPE.h2, fontWeight: "700" },
    fieldGroup: { gap: 6 },
    label: { fontSize: 12, fontWeight: "600" },
    input: {
      borderWidth: 1,
      borderRadius: RADIUS.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 14,
    },
    imageControlsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    urlRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    urlInput: { flex: 1 },
    errorText: { fontSize: 12, fontWeight: "600" },
    previewWrap: {
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      overflow: "hidden",
      height: 160,
    },
    previewImage: { width: "100%", height: "100%" },
    selectedBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    saveBtn: {
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    saveBtnText: { fontSize: 14, fontWeight: "700" },
    emptyBox: {
      alignItems: "center",
      padding: SPACE.xl,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: 6,
    },
    emptyTitle: { fontSize: 15, fontWeight: "700", textAlign: "center" },
    helperText: { fontSize: 13, textAlign: "center" },
    list: { gap: SPACE.md },
    card: {
      padding: SPACE.md,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: SPACE.sm,
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: SPACE.sm,
    },
    cardTitleWrap: { flex: 1, gap: 6 },
    badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    badgeText: { fontSize: 11, fontWeight: "600" },
    cardTitle: { fontSize: 16, fontWeight: "700" },
    cardActions: { flexDirection: "row", gap: 6 },
    iconBtn: {
      padding: 6,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    imageCardWrap: {
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      overflow: "hidden",
      height: 180,
      position: "relative",
    },
    cardImage: { width: "100%", height: "100%" },
    zoomPill: {
      position: "absolute",
      right: 8,
      bottom: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    bodyText: { fontSize: 14, lineHeight: 20 },
    gmBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      gap: 4,
    },
    gmLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
    linksRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    linkStat: { fontSize: 12, fontWeight: "600" },
  });
