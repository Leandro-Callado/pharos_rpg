import { AccountAuthForm } from "@/components/campaign/AccountAuthForm";
import { CampaignAuthForm } from "@/components/campaign/CampaignAuthForm";
import { chipWith, gmButton, RADIUS, SPACE, TYPE } from "@/constants/design-tokens";
import { ThemeColors } from "@/constants/theme";
import { AccountCredential } from "@/services/sessionSignIn";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";

type SignInMode = "table" | "account";

interface GmSignInPanelProps {
  colors: ThemeColors;
  busy: boolean;
  onTableSignIn: (baseUrl: string, name: string, pin: string) => Promise<void>;
  onAccountSignIn: (submission: { baseUrl: string } & AccountCredential) => Promise<void>;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

/**
 * Duas portas, um painel: identidade da mesa (nome + PIN) para diário e combate,
 * conta (e-mail + senha) para o que é próprio do dono da campanha — criar
 * campanha, ver rascunhos de preparação e emitir credenciais do assistente.
 */
export function GmSignInPanel({ colors, busy, onTableSignIn, onAccountSignIn }: GmSignInPanelProps) {
  const [mode, setMode] = useState<SignInMode>("table");
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;
  const infoChip = chipWith(colors, colors.gmAccent);

  return (
    <View style={[styles.outer, isDesktop && styles.outerDesktop]}>
      {isDesktop && (
        <View
          style={[
            styles.introCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.introPill,
              { backgroundColor: infoChip.backgroundColor, borderColor: infoChip.borderColor },
            ]}
          >
            <Ionicons name="shield-half" size={14} color={infoChip.color} />
            <Text style={[styles.introPillText, { color: infoChip.color }]}>
              Mesa Pharos · Mestre
            </Text>
          </View>
          <Text style={[styles.introTitle, { color: colors.text }]}>
            Conecte sua campanha
          </Text>
          <Text style={[styles.introBody, { color: colors.textSecondary }]}>
            Escolha entre entrar diretamente na mesa com nome e PIN ou autenticar com sua conta de criador para gerenciar rascunhos, sessões e credenciais.
          </Text>
          <View style={styles.introHints}>
            <View style={styles.hintRow}>
              <Ionicons name="key-outline" size={16} color={colors.gmAccent} />
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                Identidade da mesa: ideal para conduzir combate e diário ao vivo.
              </Text>
            </View>
            <View style={styles.hintRow}>
              <Ionicons name="person-outline" size={16} color={colors.gmAccent} />
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                Minha conta: cria campanhas e emite tokens de acesso.
              </Text>
            </View>
          </View>
        </View>
      )}

      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={styles.tabs}>
          <ModeTab
            colors={colors}
            label="Identidade da mesa"
            selected={mode === "table"}
            onPress={() => setMode("table")}
          />
          <ModeTab
            colors={colors}
            label="Minha conta"
            selected={mode === "account"}
            onPress={() => setMode("account")}
          />
        </View>

        {mode === "table" ? (
          <CampaignAuthForm colors={colors} role="gm" busy={busy} onSubmit={onTableSignIn} />
        ) : (
          <AccountAuthForm colors={colors} busy={busy} onSubmit={onAccountSignIn} />
        )}
      </View>
    </View>
  );
}

interface ModeTabProps {
  colors: ThemeColors;
  label: string;
  selected: boolean;
  onPress: () => void;
}

function ModeTab({ colors, label, selected, onPress }: ModeTabProps) {
  const tabChip = gmButton(colors, selected ? "solid" : "disabled");
  return (
    <TouchableOpacity
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.tab,
        {
          borderColor: tabChip.borderColor,
          backgroundColor: tabChip.backgroundColor,
        },
        webPointer,
      ]}
    >
      <Text style={[styles.tabText, { color: tabChip.color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  outer: { width: "100%", alignItems: "center", paddingTop: SPACE.md },
  outerDesktop: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "center",
    gap: SPACE.lg,
    maxWidth: 960,
    alignSelf: "center",
    paddingTop: SPACE.xl,
  },
  introCard: {
    flex: 0.9,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.xl,
    gap: SPACE.md,
    justifyContent: "center",
  },
  introPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  introPillText: { fontSize: TYPE.label, fontWeight: "700" },
  introTitle: { fontSize: TYPE.h1, fontWeight: "800", marginTop: 4 },
  introBody: { fontSize: TYPE.body, lineHeight: 22 },
  introHints: { gap: SPACE.sm, marginTop: SPACE.xs },
  hintRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  hintText: { flex: 1, fontSize: TYPE.label, lineHeight: 18 },
  wrapper: { width: "100%", alignItems: "stretch", gap: 12 },
  wrapperDesktop: { flex: 1.1 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 4, width: "100%", maxWidth: 440, alignSelf: "center" },
  tab: { flex: 1, alignItems: "center", borderWidth: 1, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  tabText: { fontSize: 14, fontWeight: "600" },
});
