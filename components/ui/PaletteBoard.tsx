// components/ui/PaletteBoard.tsx
//
// Amostra de uma paleta com elementos reais da UI (barra de HP, badges,
// campo, botão, divisor). Serve para comparar A e D lado a lado antes de
// aprovar a direção visual — docs/IDENTIDADE_VISUAL.md §9.
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import {
  contrastRatio,
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { StatBar } from "@/components/ui/StatBar";

interface Props {
  title: string;
  note: string;
  palette: Palette;
}

function Badge({ label, color, background, palette }: { label: string; color: string; background: string; palette: Palette }) {
  return (
    <View style={[styles.badge, { backgroundColor: background, borderColor: palette.border }]}>
      <Text style={{ color, fontSize: TYPE.label, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

function Readout({ palette }: { palette: Palette }) {
  const rows = [
    ["texto / surface", palette.text, palette.surface],
    ["secundário / surface", palette.textSecondary, palette.surface],
    ["onPrimary / primary", palette.onPrimary, palette.primary],
    ["border / surface", palette.border, palette.surface],
    ["erro / surface", palette.error, palette.surface],
    ["hp / surface", palette.hp, palette.surface],
    ["onAccentFill / accentFill", palette.onAccentFill, palette.accentFill],
    ["onGmFill / gmFill (mestre)", palette.onGmFill, palette.gmFill],
    ["gmAccent / surface", palette.gmAccent, palette.surface],
  ];

  return (
    <View style={styles.readout}>
      {rows.map(([label, fg, bg]) => (
        <View key={label} style={styles.readoutRow}>
          <View style={[styles.swatch, { backgroundColor: fg }]} />
          <Text style={{ color: palette.textSecondary, fontSize: TYPE.label }}>
            {label} — {contrastRatio(fg, bg).toFixed(2)}:1
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PaletteBoard({ title, note, palette }: Props) {
  // Regra do design (docs/IDENTIDADE_VISUAL.md §12): o filete existe só quando o
  // preenchimento da banda não se separa do fundo sozinho.
  const bandVsBackground = contrastRatio(palette.accentFill, palette.background);
  const needsStroke = bandVsBackground < 3;

  return (
    <View style={[styles.board, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View
        style={[
          styles.band,
          {
            backgroundColor: palette.accentFill,
            borderBottomWidth: needsStroke ? 1 : 0,
            borderBottomColor: palette.accentStroke,
          },
        ]}
      >
        <Text style={{ color: palette.onAccentFill, fontSize: TYPE.label, letterSpacing: 1 }}>
          PHAROS RPG
        </Text>
        <Text style={{ color: palette.onAccentFill, fontSize: TYPE.h2, fontWeight: "700" }}>
          {title}
        </Text>
        <Text style={{ color: palette.onAccentFill, fontSize: TYPE.label }}>
          texto/banda {contrastRatio(palette.onAccentFill, palette.accentFill).toFixed(2)}:1
          {" · "}
          banda/fundo {bandVsBackground.toFixed(2)}:1
          {" · "}
          {needsStroke ? "filete obrigatório" : "filete dispensável"}
        </Text>
      </View>

      <View style={styles.boardHead}>
        <Text style={{ color: palette.textSecondary, fontSize: TYPE.body }}>{note}</Text>
      </View>

      <View
        style={[styles.panel, { backgroundColor: palette.background, borderColor: palette.cardBorder }]}
      >
        <Text style={{ color: palette.text, fontSize: TYPE.body, marginBottom: SPACE.sm }}>
          HP do personagem · 34/60
        </Text>
        <StatBar current={34} max={60} color={palette.hp} backgroundColor={palette.inputBg} />
        <View style={{ height: SPACE.sm }} />
        <StatBar current={4} max={8} color={palette.success} backgroundColor={palette.inputBg} height={6} />
      </View>

      <View style={styles.badgeRow}>
        <Badge label="✓ preparado" color={palette.success} background={palette.background} palette={palette} />
        <Badge label="? desconhecido" color={palette.warning} background={palette.background} palette={palette} />
        <Badge label="HP baixo" color={palette.onAccentFill} background={palette.accentFill} palette={palette} />
        <Badge label="Loot" color={palette.gold} background={palette.background} palette={palette} />
      </View>

      <View style={[styles.field, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
        <Ionicons name="search" size={16} color={palette.iconDefault} />
        <Text style={{ color: palette.text, fontSize: TYPE.body }}>Buscar regra ou NPC…</Text>
      </View>

      <View style={styles.buttonRow}>
        <View style={[styles.button, { backgroundColor: palette.primary }]}>
          <Text style={{ color: palette.onPrimary, fontSize: TYPE.body, fontWeight: "600" }}>
            Ação principal
          </Text>
        </View>
        <View style={[styles.button, { backgroundColor: palette.background, borderColor: palette.border }]}>
          <Text style={{ color: palette.secondary, fontSize: TYPE.body }}>Ação secundária</Text>
        </View>
        <View style={[styles.button, gmButton(palette)]}>
          <Text style={{ color: palette.onGmFill, fontSize: TYPE.body, fontWeight: "600" }}>
            Ação do mestre
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { borderTopColor: palette.border }]} />

      <View style={styles.iconRow}>
        <Ionicons name="shield-outline" size={18} color={palette.secondary} />
        <Ionicons name="flash" size={18} color={palette.warning} />
        <Ionicons name="cash-outline" size={18} color={palette.gold} />
        <Ionicons name="close" size={18} color={palette.error} />
        <Text style={{ color: palette.textSecondary, fontSize: TYPE.label }}>
          foco: {palette.focus}
        </Text>
      </View>

      <Readout palette={palette} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { borderWidth: 1, borderRadius: RADIUS.lg, padding: SPACE.lg },
  band: {
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    borderBottomWidth: 1,
    marginBottom: SPACE.md,
  },
  boardHead: { marginBottom: SPACE.md },
  panel: { borderWidth: 1, borderRadius: RADIUS.md, padding: SPACE.md },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm, marginTop: SPACE.md },
  badge: { borderWidth: 1, borderRadius: RADIUS.sm, paddingVertical: SPACE.xs, paddingHorizontal: SPACE.sm },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.sm,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACE.sm,
    marginTop: SPACE.md,
  },
  buttonRow: { flexDirection: "row", gap: SPACE.sm, marginTop: SPACE.md },
  button: {
    borderRadius: RADIUS.md,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    borderWidth: 1,
    borderColor: "transparent",
  },
  divider: { borderTopWidth: 1, marginVertical: SPACE.md },
  iconRow: { flexDirection: "row", alignItems: "center", gap: SPACE.sm },
  readout: { marginTop: SPACE.md, gap: SPACE.xs },
  readoutRow: { flexDirection: "row", alignItems: "center", gap: SPACE.sm },
  swatch: { width: 14, height: 14, borderRadius: RADIUS.sm },
});
