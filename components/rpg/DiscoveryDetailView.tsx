import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { buttonStyle, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { findCompendiumEntryBySlug } from "@/data/compendiumData";
import type { CampaignCompendiumEntry } from "@/services/campaignApi";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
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

interface Props {
  entry: CampaignCompendiumEntry;
  colors: Palette;
  savingNote: boolean;
  onBack: () => void;
  onSaveNote: (entryId: string, note: string) => void;
}

export function DiscoveryDetailView({
  entry,
  colors,
  savingNote,
  onBack,
  onSaveNote,
}: Props) {
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [note, setNote] = useState(entry.playerNote ?? "");
  const [imageOpen, setImageOpen] = useState(false);

  useEffect(() => {
    setNote(entry.playerNote ?? "");
  }, [entry.id, entry.playerNote]);

  const catalogMatch = findCompendiumEntryBySlug(entry.slug);
  const imageSource: ImageSourcePropType | undefined = entry.image
    ? { uri: entry.image }
    : catalogMatch?.imageAsset;

  const saveStyle = buttonStyle(colors, "primary", savingNote ? "disabled" : "solid");

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backRow} onPress={onBack}>
        <Ionicons name="arrow-back" size={18} color={colors.text} />
        <Text style={styles.backText}>Voltar às descobertas</Text>
      </TouchableOpacity>

      {imageSource ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Ampliar imagem de ${entry.name}`}
          onPress={() => setImageOpen(true)}
          style={styles.bannerWrap}
        >
          <Image source={imageSource} style={styles.banner} resizeMode="cover" />
          <View style={styles.zoomBadge}>
            <Ionicons name="expand-outline" size={14} color={colors.text} />
            <Text style={styles.zoomText}>Ampliar</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.bannerPlaceholder}>
          <Ionicons
            name={entry.kind === "fauna" ? "paw-outline" : "leaf-outline"}
            size={36}
            color={colors.primary}
          />
        </View>
      )}

      <Text style={styles.title}>{entry.name}</Text>
      {!!entry.subtitle && <Text style={styles.subtitle}>{entry.subtitle}</Text>}

      <View style={styles.tagRow}>
        {!!entry.region && (
          <View style={styles.tag}><Text style={styles.tagText}>{entry.region}</Text></View>
        )}
        {!!entry.dangerLabel && (
          <View style={styles.tag}><Text style={styles.tagText}>{entry.dangerLabel}</Text></View>
        )}
        {!!entry.materialLabel && (
          <View style={styles.tag}><Text style={styles.tagText}>{entry.materialLabel}</Text></View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>O que você sabe</Text>
        <Text style={styles.loreText}>{entry.lore || "Nenhuma informação adicional."}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Anotações de Campo (Só você)</Text>
        <TextInput
          style={styles.noteInput}
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={4}
          placeholder="Anote aqui fraquezas observadas, receitas ou pistas..."
          placeholderTextColor={colors.textSecondary}
        />
        <TouchableOpacity
          disabled={savingNote}
          style={[styles.saveBtn, saveStyle]}
          onPress={() => onSaveNote(entry.id, note)}
        >
          <Text style={[styles.saveText, { color: saveStyle.color }]}>
            {savingNote ? "Salvando..." : "Salvar anotações"}
          </Text>
        </TouchableOpacity>
      </View>

      <ImageLightboxModal
        visible={imageOpen}
        source={imageSource}
        title={entry.name}
        colors={colors}
        onClose={() => setImageOpen(false)}
      />
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACE.lg, gap: SPACE.md, paddingBottom: 40 },
    backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    backText: { fontSize: TYPE.body, color: colors.text, fontWeight: "700" },
    bannerWrap: { position: "relative" },
    banner: { width: "100%", height: 190, borderRadius: RADIUS.lg, backgroundColor: colors.chipFill },
    zoomBadge: { position: "absolute", right: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    zoomText: { fontSize: TYPE.label, color: colors.text, fontWeight: "700" },
    bannerPlaceholder: { width: "100%", height: 140, borderRadius: RADIUS.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
    title: { fontSize: TYPE.h1, color: colors.text, fontWeight: "800" },
    subtitle: { fontSize: TYPE.label, color: colors.textSecondary },
    tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill, backgroundColor: colors.chipFill, borderWidth: 1, borderColor: colors.border },
    tagText: { fontSize: TYPE.label, color: colors.text, fontWeight: "600" },
    card: { backgroundColor: colors.surface, borderRadius: RADIUS.lg, padding: SPACE.md, borderWidth: 1, borderColor: colors.border, gap: SPACE.sm },
    cardLabel: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "700", textTransform: "uppercase" },
    loreText: { fontSize: TYPE.body, color: colors.text, lineHeight: 20 },
    noteInput: { backgroundColor: colors.inputBg, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, padding: SPACE.md, minHeight: 100, textAlignVertical: "top" },
    saveBtn: { alignItems: "center", justifyContent: "center", paddingVertical: 11, borderRadius: RADIUS.md },
    saveText: { fontSize: TYPE.body, fontWeight: "700" },
  });
