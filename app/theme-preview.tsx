// app/theme-preview.tsx
//
// Tela de comparação A × D × E. Não é parte do fluxo de jogo: existe só para o
// operador ver as paletas candidatas no dispositivo (ou na web) antes de
// aprovar uma direção. Remove-se quando a decisão de docs/IDENTIDADE_VISUAL.md
// §9 for tomada.
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  ACTIVE_PALETTE,
  PALETTE_LABELS,
  PALETTES,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
  type PaletteId,
} from "@/constants/design-tokens";
import { PaletteBoard } from "@/components/ui/PaletteBoard";
import { useTheme } from "@/context/ThemeContext";

const PALETTE_IDS: PaletteId[] = ["classico", "mesa", "grimorio", "vinho"];

function PaletteSwitch({
  active,
  onSelect,
  chrome,
}: {
  active: PaletteId;
  onSelect: (id: PaletteId) => void;
  chrome: Palette;
}) {
  return (
    <View style={styles.switch}>
      {PALETTE_IDS.map((id) => (
        <TouchableOpacity
          key={id}
          onPress={() => onSelect(id)}
          style={[
            styles.switchOption,
            { borderColor: chrome.border, backgroundColor: chrome.background },
            active === id && { backgroundColor: chrome.primary, borderColor: chrome.primary },
          ]}
        >
          <Text style={{ color: active === id ? chrome.onPrimary : chrome.text, fontWeight: "600" }}>
            {PALETTE_LABELS[id]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ThemePreviewScreen() {
  const { isDark, palette, setPalette, toggleTheme } = useTheme();
  const chrome = PALETTES[palette][isDark ? "dark" : "light"];

  return (
    <ScrollView style={{ backgroundColor: chrome.background }} contentContainerStyle={styles.page}>
      <Text style={{ color: chrome.text, fontSize: TYPE.h1, fontWeight: "700" }}>
        Comparação de identidade visual
      </Text>
      <Text style={{ color: chrome.textSecondary, fontSize: TYPE.body, marginBottom: SPACE.md }}>
        Padrão do app: {PALETTE_LABELS[ACTIVE_PALETTE]} · selecionado: {PALETTE_LABELS[palette]} ·
        tema {isDark ? "escuro" : "claro"}
      </Text>

      <View style={styles.toolbar}>
        <PaletteSwitch active={palette} onSelect={setPalette} chrome={chrome} />
        <TouchableOpacity
          style={[styles.themeToggle, { backgroundColor: chrome.primary, borderColor: chrome.primary }]}
          onPress={toggleTheme}
        >
          <Text style={{ color: chrome.onPrimary, fontWeight: "600" }}>
            {isDark ? "Ver modo claro" : "Ver modo escuro"}
          </Text>
        </TouchableOpacity>
      </View>

      {PALETTE_IDS.map((id) => (
        <PaletteBoard
          key={id}
          title={PALETTE_LABELS[id]}
          note={
            id === "classico"
              ? "Visual clássico original de produção (16e1d0b), com ajustes mínimos de contraste AA."
              : id === "grimorio"
                ? "Pergaminho dourado, verde esmeralda e bronze antigo. Claramente distinto do Vinho."
                : id === "vinho"
                  ? "Âncoras medidas dos artboards do Figma Make. Bordô estrutural, roxo/periwinkle para ação."
                  : "Evolução do roxo atual, com divisores corrigidos para 3:1."
          }
          palette={PALETTES[id][isDark ? "dark" : "light"]}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: SPACE.lg, gap: SPACE.lg },
  toolbar: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
  switch: { flexDirection: "row", gap: SPACE.sm },
  switchOption: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
  },
  themeToggle: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
  },
});
