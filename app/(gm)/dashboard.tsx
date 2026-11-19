import { DiceBoard } from "@/components/rpg/DiceBoard";
import {
  chipWith,
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { useCampaign } from "@/context/CampaignContext";
import { useCampaignAuth } from "@/context/CampaignAuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

interface QuickShortcut {
  label: string;
  subtitle: string;
  href: "/(gm)/campaigns" | "/(gm)/npcs" | "/(gm)/combat" | "/(gm)/gm-combat-screen";
  icon: keyof typeof Ionicons.glyphMap;
}

const SHORTCUTS: QuickShortcut[] = [
  { label: "Campanhas", subtitle: "Mesa & diário", href: "/(gm)/campaigns", icon: "globe-outline" },
  { label: "Bestiário", subtitle: "NPCs e monstros", href: "/(gm)/npcs", icon: "book-outline" },
  { label: "Combate", subtitle: "Preparar encontro", href: "/(gm)/combat", icon: "flash-outline" },
  { label: "Turnos", subtitle: "HUD em tempo real", href: "/(gm)/gm-combat-screen", icon: "shield-outline" },
];

/**
 * Painel Visão Geral do Mestre: resumo da rodada ativa, ordem do encontro,
 * atalhos rápidos de preparação e rolador de dados integrado.
 */
export default function GMDashboardScreen() {
  const { colors } = useTheme();
  const { combatants, activeTurnId, npcLibrary, logs } = useCampaign();
  const { isConnected } = useWebSocket();
  const [session] = useCampaignAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const styles = useMemo(() => getStyles(colors), [colors]);

  const activeCombatant = combatants.find((c) => c.id === activeTurnId) ?? combatants[0] ?? null;
  const statusChip = chipWith(colors, isConnected ? colors.success : colors.gmAccent);
  const statusLabel = isConnected
    ? "Mesa online"
    : session?.role === "gm"
      ? "Conta conectada"
      : "Modo local";
  const openTurnsChip = gmButton(colors, "solid");
  const ghostChip = gmButton(colors, "ghost");
  const recentLogs = logs.slice(-4).reverse();

  const renderOverviewColumn = () => (
    <View style={isWide ? styles.leftCol : styles.stackCol}>
      {/* Status da Mesa & Ativo */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.eyebrow}>Visão Geral da Mesa</Text>
            <Text style={styles.cardTitle}>
              {activeCombatant ? `Turno: ${activeCombatant.name}` : "Nenhum combate ativo"}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              { backgroundColor: statusChip.backgroundColor, borderColor: statusChip.borderColor },
            ]}
          >
            <Text style={[styles.badgeText, { color: statusChip.color }]}>
              {statusLabel}
            </Text>
          </View>
        </View>

        {activeCombatant ? (
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Vida</Text>
              <Text style={styles.metricValue}>
                {activeCombatant.hp.current}/{activeCombatant.hp.max}
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Defesa (CA)</Text>
              <Text style={styles.metricValue}>{activeCombatant.armorClass ?? 10}</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Iniciativa</Text>
              <Text style={styles.metricValue}>{activeCombatant.initiative ?? 0}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.mutedBody}>
            Adicione combatentes na aba Combate ou inicie um encontro pronto na aba Campanhas.
          </Text>
        )}

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[
              styles.primaryAction,
              { backgroundColor: openTurnsChip.backgroundColor, borderColor: openTurnsChip.borderColor },
            ]}
            onPress={() => router.push("/(gm)/gm-combat-screen")}
          >
            <Ionicons name="shield-outline" size={16} color={openTurnsChip.color} />
            <Text style={[styles.primaryActionText, { color: openTurnsChip.color }]}>
              Abrir Turnos
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.secondaryAction,
              { backgroundColor: ghostChip.backgroundColor, borderColor: ghostChip.borderColor },
            ]}
            onPress={() => router.push("/(gm)/combat")}
          >
            <Text style={[styles.secondaryActionText, { color: ghostChip.color }]}>
              Preparar ({combatants.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Ordem do Encontro */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Ordem do Encontro</Text>
          <Text style={styles.countText}>
            {combatants.length} no combate · {npcLibrary.length} no bestiário
          </Text>
        </View>
        {combatants.length === 0 ? (
          <Text style={styles.mutedBody}>Nenhum combatente adicionado ainda.</Text>
        ) : (
          <View style={styles.orderList}>
            {combatants.slice(0, 6).map((c) => {
              const isCurrent = activeCombatant?.id === c.id;
              return (
                <View
                  key={c.id}
                  style={[
                    styles.orderRow,
                    isCurrent && { borderColor: colors.gmAccent, backgroundColor: colors.inputBg },
                  ]}
                >
                  <Text style={styles.orderInit}>{c.initiative ?? 0}</Text>
                  <Text style={styles.orderName} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text style={styles.orderHp}>
                    {c.hp.current}/{c.hp.max} PV
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Atalhos Rápidos */}
      <View style={styles.shortcutsGrid}>
        {SHORTCUTS.map((item) => (
          <TouchableOpacity
            key={item.href}
            style={styles.shortcutCard}
            onPress={() => router.push(item.href)}
          >
            <Ionicons name={item.icon} size={20} color={colors.gmAccent} />
            <Text style={styles.shortcutTitle}>{item.label}</Text>
            <Text style={styles.shortcutSub}>{item.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {recentLogs.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Últimos Eventos do Combate</Text>
          <View style={styles.orderList}>
            {recentLogs.map((entry, idx) => (
              <Text key={`${idx}-${entry}`} style={styles.logLine} numberOfLines={1}>
                • {entry}
              </Text>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={isWide ? styles.desktopGrid : styles.stackCol}>
        {renderOverviewColumn()}
        <View style={isWide ? styles.rightCol : styles.stackCol}>
          <DiceBoard
            embedded
            accentColor={colors.gmAccent}
            buttonFillColor={colors.gmFill}
            buttonInkColor={colors.onGmFill}
            resultLabel="Mestre"
            historyTitle="Log de Dados do Mestre"
            emptyText="Role o destino dos jogadores"
          />
        </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACE.md, paddingBottom: 40 },
    desktopGrid: { flexDirection: "row", alignItems: "flex-start", gap: SPACE.md },
    leftCol: { flex: 1.15, gap: SPACE.md },
    rightCol: { flex: 1 },
    stackCol: { gap: SPACE.md },
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.md,
      gap: SPACE.sm,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: SPACE.sm,
      flexWrap: "wrap",
    },
    eyebrow: {
      color: colors.gmAccent,
      fontSize: TYPE.label,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    cardTitle: {
      color: colors.text,
      fontSize: TYPE.h1,
      fontWeight: "800",
    },
    sectionTitle: {
      color: colors.text,
      fontSize: TYPE.h2,
      fontWeight: "800",
    },
    countText: {
      color: colors.textSecondary,
      fontSize: TYPE.label,
      fontWeight: "600",
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
    },
    badgeText: {
      fontSize: TYPE.label,
      fontWeight: "700",
    },
    metricsRow: {
      flexDirection: "row",
      gap: SPACE.sm,
    },
    metricBox: {
      flex: 1,
      backgroundColor: colors.inputBg,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.sm,
      alignItems: "center",
    },
    metricLabel: {
      color: colors.textSecondary,
      fontSize: TYPE.label,
      fontWeight: "700",
    },
    metricValue: {
      color: colors.text,
      fontSize: TYPE.h1,
      fontWeight: "800",
    },
    mutedBody: {
      color: colors.textSecondary,
      fontSize: TYPE.body,
      lineHeight: 20,
    },
    cardActions: {
      flexDirection: "row",
      gap: SPACE.sm,
      marginTop: 4,
    },
    primaryAction: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      borderRadius: RADIUS.md,
      borderWidth: 1,
    },
    primaryActionText: {
      fontSize: TYPE.body,
      fontWeight: "700",
    },
    secondaryAction: {
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryActionText: {
      fontSize: TYPE.body,
      fontWeight: "700",
    },
    orderList: { gap: 6 },
    orderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    orderInit: {
      width: 28,
      textAlign: "center",
      color: colors.gmAccent,
      fontWeight: "800",
      fontSize: TYPE.body,
    },
    orderName: {
      flex: 1,
      color: colors.text,
      fontSize: TYPE.body,
      fontWeight: "600",
    },
    orderHp: {
      color: colors.textSecondary,
      fontSize: TYPE.label,
      fontWeight: "700",
    },
    shortcutsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: SPACE.sm,
    },
    shortcutCard: {
      flexBasis: "48%",
      flexGrow: 1,
      minWidth: 160,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.sm,
      gap: 4,
    },
    shortcutTitle: {
      color: colors.text,
      fontSize: TYPE.body,
      fontWeight: "700",
    },
    shortcutSub: {
      color: colors.textSecondary,
      fontSize: TYPE.label,
    },
    logLine: {
      color: colors.textSecondary,
      fontSize: TYPE.label,
      lineHeight: 18,
    },
  });
