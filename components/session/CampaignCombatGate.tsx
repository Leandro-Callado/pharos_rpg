import {
  buttonStyle,
  chipFor,
  chipWith,
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { useCampaignAuth } from "@/context/CampaignAuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  CampaignApiError,
  type CampaignSummary,
  createCampaignApi,
} from "@/services/campaignApi";
import { masterCampaigns, playerCampaigns } from "@/services/campaignView";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface CampaignCombatGateProps {
  role: "gm" | "player";
  title: string;
  subtitle: string;
  connectionError: string | null;
  onSelectCampaign: (campaign: CampaignSummary) => void;
  onOpenCampaigns: () => void;
  extraAction?: React.ReactNode;
}

/**
 * Portal autenticado de entrada no combate ao vivo: substitui o formulário
 * legado de IP/Sala listando as campanhas da sessão atual.
 */
export function CampaignCombatGate({
  role,
  title,
  subtitle,
  connectionError,
  onSelectCampaign,
  onOpenCampaigns,
  extraAction,
}: CampaignCombatGateProps) {
  const { colors } = useTheme();
  const [session] = useCampaignAuth();
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const styles = useMemo(() => getStyles(colors), [colors]);
  const isGm = role === "gm";
  const hasMatchingSession = session?.role === role;
  const primaryBtn = isGm
    ? gmButton(colors, "solid")
    : buttonStyle(colors, "primary", "solid");
  const refreshBtn = isGm
    ? gmButton(colors, "ghost")
    : buttonStyle(colors, "primary", "ghost");
  const accentColor = isGm ? colors.gmAccent : colors.primary;
  const badgeChip = isGm ? chipWith(colors, colors.gmAccent) : chipFor(colors, "primary");

  const loadCampaigns = useCallback(async () => {
    if (!session || session.role !== role) {
      setCampaigns([]);
      return;
    }
    setLoading(true);
    setFetchError(null);
    try {
      const api = createCampaignApi({
        baseUrl: session.baseUrl,
        getAccessToken: () => session.token,
      });
      const list = await api.listCampaigns();
      setCampaigns(isGm ? masterCampaigns(list) : playerCampaigns(list));
    } catch (cause) {
      if (cause instanceof CampaignApiError && cause.status === 401) {
        setFetchError("Sessão expirada. Entre novamente na aba Campanhas.");
      } else {
        setFetchError("Não foi possível carregar suas campanhas.");
      }
    } finally {
      setLoading(false);
    }
  }, [session, role, isGm]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={[styles.iconBadge, badgeChip]}>
            <Ionicons name="wifi" size={26} color={accentColor} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {connectionError ? (
          <View style={[styles.alertBox, chipFor(colors, "error")]}>
            <Text style={[styles.alertText, { color: chipFor(colors, "error").color }]}>
              {connectionError}
            </Text>
          </View>
        ) : null}

        {!hasMatchingSession ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Entre em uma campanha primeiro</Text>
            <Text style={styles.emptyDesc}>
              O combate ao vivo agora usa sua sessão autenticada de campanha, sem precisar digitar IP ou código de sala.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onOpenCampaigns}
              style={[styles.primaryBtn, primaryBtn]}
            >
              <Ionicons name="map-outline" size={18} color={primaryBtn.color} />
              <Text style={[styles.primaryBtnText, { color: primaryBtn.color }]}>
                Ir para Campanhas
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.sectionLabel}>Suas Campanhas</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={loadCampaigns}
                disabled={loading}
                style={[styles.refreshBtn, refreshBtn]}
              >
                <Ionicons name="refresh" size={14} color={refreshBtn.color} />
                <Text style={[styles.refreshText, { color: refreshBtn.color }]}>
                  Atualizar
                </Text>
              </TouchableOpacity>
            </View>

            {fetchError ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {fetchError}
              </Text>
            ) : null}

            {loading ? (
              <ActivityIndicator color={accentColor} style={styles.loader} />
            ) : campaigns.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyDesc}>
                  Nenhuma campanha encontrada nesta conta.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={onOpenCampaigns}
                  style={[styles.primaryBtn, primaryBtn]}
                >
                  <Text style={[styles.primaryBtnText, { color: primaryBtn.color }]}>
                    Gerenciar Campanhas
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              campaigns.map((campaign) => (
                <View key={campaign.id} style={styles.campaignRow}>
                  <View style={styles.campaignInfo}>
                    <Text style={styles.campaignName}>{campaign.name}</Text>
                    <Text style={styles.campaignMeta}>
                      {isGm
                        ? "Sala do Mestre"
                        : campaign.characterId
                          ? "Ficha vinculada"
                          : "Vincule sua ficha em Campanhas"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => onSelectCampaign(campaign)}
                    style={[styles.enterBtn, primaryBtn]}
                  >
                    <Text style={[styles.enterBtnText, { color: primaryBtn.color }]}>
                      Entrar
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {extraAction}
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    container: {
      flexGrow: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: SPACE.lg,
    },
    card: {
      width: "100%",
      maxWidth: 480,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: SPACE.xl,
      gap: SPACE.md,
    },
    header: { alignItems: "center", gap: SPACE.xs },
    iconBadge: {
      width: 52,
      height: 52,
      borderRadius: RADIUS.pill,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: SPACE.xs,
    },
    title: {
      fontSize: TYPE.h1,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
    },
    subtitle: {
      fontSize: TYPE.body,
      color: colors.textSecondary,
      textAlign: "center",
    },
    alertBox: {
      padding: SPACE.md,
      borderRadius: RADIUS.md,
    },
    alertText: {
      fontSize: TYPE.label,
      fontWeight: "600",
    },
    emptyBox: {
      gap: SPACE.md,
      alignItems: "center",
      paddingVertical: SPACE.sm,
    },
    emptyTitle: {
      fontSize: TYPE.h2,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
    },
    emptyDesc: {
      fontSize: TYPE.body,
      color: colors.textSecondary,
      textAlign: "center",
    },
    listSection: { gap: SPACE.sm },
    listHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sectionLabel: {
      fontSize: TYPE.label,
      fontWeight: "700",
      color: colors.textSecondary,
      textTransform: "uppercase",
    },
    refreshBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.xs,
      paddingHorizontal: SPACE.sm,
      paddingVertical: SPACE.xs,
      borderRadius: RADIUS.pill,
    },
    refreshText: { fontSize: TYPE.label, fontWeight: "600" },
    errorText: {
      fontSize: TYPE.label,
      color: colors.error,
      fontWeight: "600",
    },
    loader: { marginVertical: SPACE.md },
    campaignRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: SPACE.sm,
      padding: SPACE.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    campaignInfo: { flex: 1, gap: 2 },
    campaignName: { fontSize: TYPE.body, fontWeight: "700", color: colors.text },
    campaignMeta: { fontSize: TYPE.label, color: colors.textSecondary },
    enterBtn: {
      paddingHorizontal: SPACE.md,
      paddingVertical: SPACE.sm,
      borderRadius: RADIUS.md,
    },
    enterBtnText: { fontSize: TYPE.label, fontWeight: "700" },
    primaryBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.sm,
      paddingHorizontal: SPACE.lg,
      paddingVertical: SPACE.md,
      borderRadius: RADIUS.md,
      width: "100%",
    },
    primaryBtnText: { fontSize: TYPE.body, fontWeight: "700" },
  });
