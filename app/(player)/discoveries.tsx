import { DiscoveryDetailView } from "@/components/rpg/DiscoveryDetailView";
import { buttonStyle, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCampaignAuth } from "@/context/CampaignAuthContext";
import { useTheme } from "@/context/ThemeContext";
import { findCompendiumEntryBySlug } from "@/data/compendiumData";
import {
  type CampaignCompendiumEntry,
  type CampaignSummary,
  createCampaignApi,
} from "@/services/campaignApi";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  type ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function PlayerDiscoveriesScreen() {
  const [session] = useCampaignAuth();
  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const router = useRouter();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [entries, setEntries] = useState<CampaignCompendiumEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("Todas");
  const [selectedEntry, setSelectedEntry] = useState<CampaignCompendiumEntry | null>(null);

  const loadDiscoveries = useCallback(async () => {
    if (!session) {
      setCampaigns([]);
      setEntries([]);
      return;
    }
    setLoading(true);
    try {
      const api = createCampaignApi({
        baseUrl: session.baseUrl,
        getAccessToken: () => session.token,
      });
      const list = await api.listCampaigns();
      setCampaigns(list);
      const targetId = activeCampaignId && list.some((c) => c.id === activeCampaignId)
        ? activeCampaignId
        : list[0]?.id ?? null;
      setActiveCampaignId(targetId);
      if (targetId) {
        const comp = await api.listCompendium(targetId);
        setEntries(comp);
      } else {
        setEntries([]);
      }
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [session, activeCampaignId]);

  useEffect(() => {
    loadDiscoveries();
  }, [loadDiscoveries]);

  const regions = useMemo(
    () => ["Todas", ...Array.from(new Set(entries.map((e) => e.region || "").filter(Boolean)))],
    [entries],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (regionFilter !== "Todas" && e.region !== regionFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.subtitle ?? "").toLowerCase().includes(q) ||
        (e.region ?? "").toLowerCase().includes(q)
      );
    });
  }, [entries, regionFilter, searchQuery]);

  const faunaList = useMemo(() => filtered.filter((e) => e.kind === "fauna"), [filtered]);
  const floraList = useMemo(() => filtered.filter((e) => e.kind === "flora"), [filtered]);

  const handleSaveNote = async (entryId: string, note: string) => {
    if (!session || !activeCampaignId) return;
    setSavingNote(true);
    try {
      const api = createCampaignApi({
        baseUrl: session.baseUrl,
        getAccessToken: () => session.token,
      });
      await api.saveCompendiumNote(activeCampaignId, entryId, note);
      setEntries((prev) =>
        prev.map((e) => (e.id === entryId ? { ...e, playerNote: note } : e)),
      );
      setSelectedEntry((prev) => (prev?.id === entryId ? { ...prev, playerNote: note } : prev));
      showAlert("Salvo", "Anotações de campo atualizadas.");
    } catch {
      showAlert("Erro", "Não foi possível salvar suas anotações.");
    } finally {
      setSavingNote(false);
    }
  };

  if (selectedEntry) {
    return (
      <DiscoveryDetailView
        entry={selectedEntry}
        colors={colors}
        savingNote={savingNote}
        onBack={() => setSelectedEntry(null)}
        onSaveNote={handleSaveNote}
      />
    );
  }

  const primaryBtn = buttonStyle(colors, "primary", "solid");

  if (!loading && entries.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyCard}>
          <Ionicons name="compass-outline" size={40} color={colors.primary} />
          <Text style={styles.emptyTitle}>Nenhuma descoberta ainda</Text>
          <Text style={styles.emptyBody}>
            {session
              ? "Quando o mestre compartilhar criaturas ou ervas com você, elas aparecerão aqui."
              : "Conecte-se a uma campanha na aba Sessão para acessar as descobertas da mesa."}
          </Text>
          <TouchableOpacity
            style={[styles.emptyBtn, primaryBtn]}
            onPress={() => router.push("/(player)/session-combat")}
          >
            <Text style={[styles.emptyBtnText, { color: primaryBtn.color }]}>Voltar à campanha</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const renderSection = (title: string, items: CampaignCompendiumEntry[]) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {items.map((entry) => {
          const catalogMatch = findCompendiumEntryBySlug(entry.slug);
          const img: ImageSourcePropType | undefined = entry.image
            ? { uri: entry.image }
            : catalogMatch?.imageAsset;
          return (
            <TouchableOpacity
              key={entry.id}
              style={styles.card}
              onPress={() => setSelectedEntry(entry)}
            >
              {img ? (
                <Image source={img} style={styles.thumb} />
              ) : (
                <View style={styles.thumbFallback}>
                  <Ionicons
                    name={entry.kind === "fauna" ? "paw-outline" : "leaf-outline"}
                    size={20}
                    color={colors.primary}
                  />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.cardName} numberOfLines={1}>{entry.name}</Text>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {entry.region || "Pharos"}
                  {entry.dangerLabel ? ` · ${entry.dangerLabel}` : ""}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {campaigns.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {campaigns.map((c) => {
            const active = c.id === activeCampaignId;
            const style = buttonStyle(colors, "primary", active ? "solid" : "ghost");
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, style]}
                onPress={() => setActiveCampaignId(c.id)}
              >
                <Text style={[styles.chipText, { color: style.color }]}>{c.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.noticeBox}>
        <Ionicons name="eye-outline" size={16} color={colors.primary} />
        <Text style={styles.noticeText}>Apenas descobertas compartilhadas com você.</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Buscar criatura, planta ou região..."
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      {regions.length > 1 && (
        <View style={styles.chipWrap}>
          {regions.map((reg) => {
            const style = buttonStyle(colors, "primary", regionFilter === reg ? "solid" : "ghost");
            return (
              <TouchableOpacity
                key={reg}
                style={[styles.chip, style]}
                onPress={() => setRegionFilter(reg)}
              >
                <Text style={[styles.chipText, { color: style.color }]}>{reg}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {renderSection("Fauna", faunaList)}
      {renderSection("Herbário", floraList)}
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACE.lg, gap: SPACE.md, paddingBottom: 40 },
    emptyWrap: { flex: 1, backgroundColor: colors.background, justifyContent: "center", padding: SPACE.xl },
    emptyCard: { backgroundColor: colors.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: colors.border, padding: SPACE.xl, alignItems: "center", gap: SPACE.md },
    emptyTitle: { fontSize: TYPE.h2, color: colors.text, fontWeight: "800", textAlign: "center" },
    emptyBody: { fontSize: TYPE.body, color: colors.textSecondary, textAlign: "center" },
    emptyBtn: { paddingHorizontal: SPACE.lg, paddingVertical: 11, borderRadius: RADIUS.md },
    emptyBtnText: { fontSize: TYPE.body, fontWeight: "700" },
    noticeBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: colors.border, padding: SPACE.sm },
    noticeText: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "600" },
    searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 8 },
    searchInput: { flex: 1, color: colors.text, fontSize: 14, minWidth: 0 },
    chipRow: { gap: 8, paddingVertical: 2 },
    chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
    chipText: { fontSize: 12, fontWeight: "700" },
    section: { gap: SPACE.sm },
    sectionTitle: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "700", textTransform: "uppercase" },
    card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, padding: SPACE.sm },
    thumb: { width: 48, height: 48, borderRadius: RADIUS.sm, backgroundColor: colors.chipFill },
    thumbFallback: { width: 48, height: 48, borderRadius: RADIUS.sm, backgroundColor: colors.chipFill, alignItems: "center", justifyContent: "center" },
    cardName: { fontSize: TYPE.body, color: colors.text, fontWeight: "700" },
    cardMeta: { fontSize: TYPE.label, color: colors.textSecondary },
  });
