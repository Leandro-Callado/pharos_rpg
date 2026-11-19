import { gmButton, RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import type { CompendiumKind } from "@/data/compendiumTypes";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export interface CompendiumEntryDraft {
  id?: string;
  slug?: string;
  kind: CompendiumKind;
  name: string;
  subtitle: string;
  region: string;
  subtype: string;
  dangerLabel: string;
  materialLabel: string;
  lore: string;
  image?: string | null;
}

interface Props {
  visible: boolean;
  colors: Palette;
  initialKind: CompendiumKind;
  initialEntry?: CompendiumEntryDraft | null;
  onClose: () => void;
  onSave: (draft: CompendiumEntryDraft) => void;
}

export function CompendiumEntryModal({
  visible,
  colors,
  initialKind,
  initialEntry,
  onClose,
  onSave,
}: Props) {
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [kind, setKind] = useState<CompendiumKind>(initialKind);
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [region, setRegion] = useState("Masurig");
  const [subtype, setSubtype] = useState("");
  const [dangerLabel, setDangerLabel] = useState("");
  const [materialLabel, setMaterialLabel] = useState("");
  const [lore, setLore] = useState("");
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setKind(initialEntry?.kind ?? initialKind);
    setName(initialEntry?.name ?? "");
    setSubtitle(initialEntry?.subtitle ?? "");
    setRegion(initialEntry?.region ?? "Masurig");
    setSubtype(initialEntry?.subtype ?? "");
    setDangerLabel(initialEntry?.dangerLabel ?? (initialKind === "fauna" ? "Moderado" : "Seguro"));
    setMaterialLabel(initialEntry?.materialLabel ?? "");
    setLore(initialEntry?.lore ?? "");
    setImage(initialEntry?.image ?? null);
  }, [visible, initialKind, initialEntry]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImage(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const canSave = name.trim().length > 0;
  const saveBtn = gmButton(colors, canSave ? "solid" : "disabled");
  const ghostBtn = gmButton(colors, "ghost");

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      id: initialEntry?.id,
      slug: initialEntry?.slug,
      kind,
      name: name.trim(),
      subtitle: subtitle.trim(),
      region: region.trim() || "Masurig",
      subtype: subtype.trim(),
      dangerLabel: dangerLabel.trim(),
      materialLabel: materialLabel.trim(),
      lore: lore.trim(),
      image,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {initialEntry ? "Editar Entrada" : "Nova Entrada do Compêndio"}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.row}>
              {(["fauna", "flora"] as CompendiumKind[]).map((k) => {
                const chip = gmButton(colors, kind === k ? "solid" : "ghost");
                return (
                  <TouchableOpacity
                    key={k}
                    style={[styles.tabBtn, { backgroundColor: chip.backgroundColor, borderColor: chip.borderColor }]}
                    onPress={() => setKind(k)}
                  >
                    <Text style={[styles.tabText, { color: chip.color }]}>
                      {k === "fauna" ? "Fauna" : "Herbário"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Nome *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Lobo das Cinzas"
              placeholderTextColor={colors.textSecondary}
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Subtítulo</Text>
                <TextInput
                  style={styles.input}
                  value={subtitle}
                  onChangeText={setSubtitle}
                  placeholder="Ex: Caçador da Tundra"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Região</Text>
                <TextInput
                  style={styles.input}
                  value={region}
                  onChangeText={setRegion}
                  placeholder="Terug / Latores..."
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>
                  {kind === "fauna" ? "Perigo" : "Toxicidade / Risco"}
                </Text>
                <TextInput
                  style={styles.input}
                  value={dangerLabel}
                  onChangeText={setDangerLabel}
                  placeholder={kind === "fauna" ? "Baixo / Alto / Extremo" : "Seguro / Tóxico"}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>
                  {kind === "fauna" ? "Material / Recurso" : "Uso Medicinal / Material"}
                </Text>
                <TextInput
                  style={styles.input}
                  value={materialLabel}
                  onChangeText={setMaterialLabel}
                  placeholder="Ex: Couro, Antisséptico"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <Text style={styles.label}>Imagem de referência (URL ou Galeria)</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1, minWidth: 0 }]}
                value={image ?? ""}
                onChangeText={(txt) => setImage(txt || null)}
                placeholder="https://... ou selecione da galeria"
                placeholderTextColor={colors.textSecondary}
              />
              <TouchableOpacity
                style={[styles.pickBtn, { backgroundColor: ghostBtn.backgroundColor, borderColor: ghostBtn.borderColor }]}
                onPress={pickImage}
              >
                <Ionicons name="image-outline" size={16} color={ghostBtn.color} />
                <Text style={[styles.tabText, { color: ghostBtn.color }]}>Galeria</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Lore e Descrição</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={lore}
              onChangeText={setLore}
              multiline
              numberOfLines={4}
              placeholder="Características, habitat, comportamento e lendas..."
              placeholderTextColor={colors.textSecondary}
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              disabled={!canSave}
              style={[styles.saveBtn, { backgroundColor: saveBtn.backgroundColor, borderColor: saveBtn.borderColor }]}
              onPress={handleSave}
            >
              <Text style={[styles.saveText, { color: saveBtn.color }]}>Salvar entrada</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center", padding: SPACE.lg },
    card: { width: "100%", maxWidth: 560, maxHeight: "88%", backgroundColor: colors.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: SPACE.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
    title: { fontSize: TYPE.h2, color: colors.text, fontWeight: "700" },
    body: { padding: SPACE.lg, gap: SPACE.sm },
    row: { flexDirection: "row", gap: SPACE.sm, alignItems: "center" },
    col: { flex: 1, minWidth: 0 },
    tabBtn: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: RADIUS.sm, borderWidth: 1 },
    tabText: { fontSize: TYPE.label, fontWeight: "700" },
    label: { fontSize: TYPE.label, color: colors.textSecondary, fontWeight: "700", marginTop: 4 },
    input: { backgroundColor: colors.inputBg, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8, minWidth: 0 },
    textArea: { minHeight: 96, textAlignVertical: "top" },
    pickBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: RADIUS.sm, borderWidth: 1 },
    footer: { padding: SPACE.lg, borderTopWidth: 1, borderTopColor: colors.border },
    saveBtn: { alignItems: "center", paddingVertical: 11, borderRadius: RADIUS.sm, borderWidth: 1 },
    saveText: { fontSize: TYPE.body, fontWeight: "700" },
  });
