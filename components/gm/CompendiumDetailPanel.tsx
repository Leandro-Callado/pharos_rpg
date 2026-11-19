import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import {
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import type { CompendiumKind } from "@/data/compendiumTypes";
import type { CampaignMember, CompendiumVisibility } from "@/services/campaignApi";
import type { NpcTemplate } from "@/types/rpg";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  type ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export interface CompendiumDisplayItem {
  id: string;
  slug: string;
  kind: CompendiumKind;
  name: string;
  subtitle: string;
  region: string;
  subtype: string;
  dangerLabel: string;
  materialLabel: string;
  lore: string;
  imageAsset?: ImageSourcePropType;
  imageUri?: string | null;
  visibility: CompendiumVisibility;
  visibleToMemberIds: string[];
  combatTemplate?: NpcTemplate;
  isCustom?: boolean;
}

interface Props {
  item: CompendiumDisplayItem | null;
  colors: Palette;
  members: CampaignMember[];
  hasCampaign: boolean;
  savingVisibility: boolean;
  onSaveVisibility: (
    item: CompendiumDisplayItem,
    visibility: CompendiumVisibility,
    memberIds: string[],
  ) => void;
  onEditCombatStatus?: (item: CompendiumDisplayItem) => void;
  onAddToCombat?: (item: CompendiumDisplayItem) => void;
  onEditEntry?: (item: CompendiumDisplayItem) => void;
}

const VISIBILITY_OPTIONS: { key: CompendiumVisibility; label: string }[] = [
  { key: "gm", label: "Oculto" },
  { key: "party", label: "Todos" },
  { key: "selected", label: "Selecionar" },
];

export function CompendiumDetailPanel({
  item,
  colors,
  members,
  hasCampaign,
  savingVisibility,
  onSaveVisibility,
  onEditCombatStatus,
  onAddToCombat,
  onEditEntry,
}: Props) {
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [draftVis, setDraftVis] = useState<CompendiumVisibility>("gm");
  const [draftMembers, setDraftMembers] = useState<string[]>([]);
  const [imageOpen, setImageOpen] = useState(false);

  useEffect(() => {
    setDraftVis(item?.visibility ?? "gm");
    setDraftMembers(item?.visibleToMemberIds ?? []);
  }, [item?.id, item?.visibility, item?.visibleToMemberIds]);

  const solidBtn = gmButton(colors, savingVisibility ? "disabled" : "solid");
  const ghostBtn = gmButton(colors, "ghost");
  const players = members.filter((m) => m.role === "player");

  if (!item) {
    return (
      <View style={styles.emptyCard}>
        <Ionicons name="leaf-outline" size={32} color={colors.gmAccent} />
        <Text style={styles.emptyTitle}>Selecione uma entrada</Text>
        <Text style={styles.emptySub}>
          Escolha uma criatura de Fauna ou planta do Herbário para ver o lore, configurar status de combate ou revelar aos jogadores.
        </Text>
      </View>
    );
  }

  const imageSource: ImageSourcePropType | undefined = item.imageUri
    ? { uri: item.imageUri }
    : item.imageAsset;

  const toggleMember = (memberId: string) => {
    setDraftMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  return (
    <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent}>
      {imageSource ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Ampliar imagem de ${item.name}`}
          onPress={() => setImageOpen(true)}
          style={styles.bannerWrap}
        >
          <Image source={imageSource} style={styles.bannerImage} resizeMode="cover" />
          <View style={styles.zoomBadge}>
            <Ionicons name="expand-outline" size={14} color={colors.text} />
            <Text style={styles.zoomText}>Ampliar</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.bannerPlaceholder}>
          <Ionicons
            name={item.kind === "fauna" ? "paw-outline" : "leaf-outline"}
            size={36}
            color={colors.gmAccent}
          />
          <Text style={styles.placeholderText}>Sem imagem de referência</Text>
        </View>
      )}

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{item.name}</Text>
          {!!item.subtitle && <Text style={styles.subtitle}>{item.subtitle}</Text>}
        </View>
        {onEditEntry && (
          <TouchableOpacity
            style={[styles.chipBtn, { backgroundColor: ghostBtn.backgroundColor, borderColor: ghostBtn.borderColor }]}
            onPress={() => onEditEntry(item)}
          >
            <Ionicons name="create-outline" size={14} color={ghostBtn.color} />
            <Text style={[styles.chipBtnText, { color: ghostBtn.color }]}>Editar</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tagRow}>
        {!!item.region && (
          <View style={styles.tag}><Text style={styles.tagText}>{item.region}</Text></View>
        )}
        {!!item.dangerLabel && (
          <View style={styles.tag}><Text style={styles.tagText}>Perigo: {item.dangerLabel}</Text></View>
        )}
        {!!item.materialLabel && (
          <View style={styles.tag}><Text style={styles.tagText}>{item.materialLabel}</Text></View>
        )}
      </View>

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Lore</Text>
        <Text style={styles.loreText}>{item.lore || "Sem descrição registrada."}</Text>
      </View>

      {item.kind === "fauna" && item.combatTemplate && (
        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>Status de Combate (Oculto aos jogadores)</Text>
          <View style={styles.statsRow}>
            <StatChip label="Nível" value={String(item.combatTemplate.level)} colors={colors} />
            <StatChip label="PV" value={String(item.combatTemplate.maxHp)} colors={colors} />
            <StatChip label="CA" value={String(item.combatTemplate.armorClass)} colors={colors} />
            <StatChip label="Foco" value={String(item.combatTemplate.maxFocus)} colors={colors} />
            <StatChip label="Init" value={`+${item.combatTemplate.initiativeBonus}`} colors={colors} />
            {(item.combatTemplate.legendaryActionsMax ?? 0) > 0 && (
              <StatChip label="Lendárias" value={String(item.combatTemplate.legendaryActionsMax)} colors={colors} />
            )}
          </View>
          {item.combatTemplate.skills.length > 0 && (
            <View style={{ gap: 4 }}>
              {item.combatTemplate.skills.map((skill) => (
                <Text key={skill.id} style={styles.skillLine}>
                  • {skill.name} ({skill.actionType}, {skill.cost} Foco)
                  {skill.buffEffect ? ` — ${skill.buffEffect}` : ""}
                </Text>
              ))}
            </View>
          )}
          <View style={styles.actionRow}>
            {onEditCombatStatus && (
              <TouchableOpacity
                style={[styles.chipBtn, { backgroundColor: ghostBtn.backgroundColor, borderColor: ghostBtn.borderColor }]}
                onPress={() => onEditCombatStatus(item)}
              >
                <Ionicons name="options-outline" size={14} color={ghostBtn.color} />
                <Text style={[styles.chipBtnText, { color: ghostBtn.color }]}>Editar Status</Text>
              </TouchableOpacity>
            )}
            {onAddToCombat && (
              <TouchableOpacity
                style={[styles.chipBtn, { backgroundColor: solidBtn.backgroundColor, borderColor: solidBtn.borderColor }]}
                onPress={() => onAddToCombat(item)}
              >
                <Ionicons name="flash-outline" size={14} color={solidBtn.color} />
                <Text style={[styles.chipBtnText, { color: solidBtn.color }]}>Adicionar ao Combate</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Visibilidade na Campanha</Text>
        <View style={styles.visRow}>
          {VISIBILITY_OPTIONS.map((opt) => {
            const active = draftVis === opt.key;
            const chipStyle = gmButton(colors, active ? "solid" : "ghost");
            return (
              <TouchableOpacity
                key={opt.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.visBtn, { backgroundColor: chipStyle.backgroundColor, borderColor: chipStyle.borderColor }]}
                onPress={() => setDraftVis(opt.key)}
              >
                <Text style={[styles.visBtnText, { color: chipStyle.color }]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {draftVis === "selected" && (
          <View style={styles.membersBox}>
            {players.length === 0 ? (
              <Text style={styles.helperText}>
                {hasCampaign ? "Nenhum jogador na campanha ainda." : "Conecte-se a uma campanha para selecionar jogadores."}
              </Text>
            ) : (
              players.map((m) => {
                const checked = draftMembers.includes(m.id);
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={styles.memberRow}
                    onPress={() => toggleMember(m.id)}
                  >
                    <Ionicons
                      name={checked ? "checkbox" : "square-outline"}
                      size={18}
                      color={checked ? colors.gmAccent : colors.textSecondary}
                    />
                    <Text style={styles.memberName}>{m.name}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        <TouchableOpacity
          disabled={savingVisibility}
          style={[styles.saveVisBtn, { backgroundColor: solidBtn.backgroundColor, borderColor: solidBtn.borderColor }]}
          onPress={() => onSaveVisibility(item, draftVis, draftMembers)}
        >
          <Text style={[styles.saveVisText, { color: solidBtn.color }]}>
            {savingVisibility ? "Salvando..." : "Salvar visibilidade"}
          </Text>
        </TouchableOpacity>
      </View>

      <ImageLightboxModal
        visible={imageOpen}
        source={imageSource}
        title={item.name}
        colors={colors}
        onClose={() => setImageOpen(false)}
      />
    </ScrollView>
  );
}

function StatChip({ label, value, colors }: { label: string; value: string; colors: Palette }) {
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      <Text style={{ fontSize: 10, color: colors.textSecondary, fontWeight: "700" }}>{label}</Text>
      <Text style={{ fontSize: 14, color: colors.text, fontWeight: "800" }}>{value}</Text>
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    panel: { flex: 1, backgroundColor: colors.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: colors.border },
    panelContent: { padding: SPACE.lg, gap: SPACE.md },
    emptyCard: { flex: 1, backgroundColor: colors.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", padding: SPACE.xl, gap: SPACE.sm },
    emptyTitle: { fontSize: TYPE.h2, color: colors.text, fontWeight: "700" },
    emptySub: { fontSize: TYPE.body, color: colors.textSecondary, textAlign: "center", maxWidth: 340 },
    bannerWrap: { position: "relative" },
    bannerImage: { width: "100%", height: 180, borderRadius: RADIUS.md, backgroundColor: colors.chipFill },
    zoomBadge: { position: "absolute", right: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    zoomText: { fontSize: TYPE.label, color: colors.text, fontWeight: "700" },
    bannerPlaceholder: { width: "100%", height: 140, borderRadius: RADIUS.md, backgroundColor: colors.chipFill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", gap: 6 },
    placeholderText: { fontSize: TYPE.label, color: colors.textSecondary },
    headerRow: { flexDirection: "row", alignItems: "flex-start", gap: SPACE.sm },
    title: { fontSize: TYPE.h1, color: colors.text, fontWeight: "800" },
    subtitle: { fontSize: TYPE.label, color: colors.textSecondary, marginTop: 2 },
    tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill, backgroundColor: colors.chipFill, borderWidth: 1, borderColor: colors.border },
    tagText: { fontSize: TYPE.label, color: colors.text, fontWeight: "600" },
    cardSection: { backgroundColor: colors.inputBg, borderRadius: RADIUS.md, padding: SPACE.md, borderWidth: 1, borderColor: colors.border, gap: SPACE.sm },
    sectionTitle: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "700", textTransform: "uppercase" },
    loreText: { fontSize: TYPE.body, color: colors.text, lineHeight: 20 },
    statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    skillLine: { fontSize: TYPE.label, color: colors.textSecondary },
    actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    chipBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.sm, borderWidth: 1 },
    chipBtnText: { fontSize: TYPE.label, fontWeight: "700" },
    visRow: { flexDirection: "row", gap: 8 },
    visBtn: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: RADIUS.sm, borderWidth: 1 },
    visBtnText: { fontSize: TYPE.label, fontWeight: "700" },
    membersBox: { gap: 6, paddingTop: 4 },
    memberRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
    memberName: { fontSize: TYPE.body, color: colors.text },
    helperText: { fontSize: TYPE.label, color: colors.textSecondary },
    saveVisBtn: { alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: RADIUS.sm, borderWidth: 1, marginTop: 4 },
    saveVisText: { fontSize: TYPE.body, fontWeight: "700" },
  });
