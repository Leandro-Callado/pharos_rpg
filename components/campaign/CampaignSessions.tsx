import { ThemeColors } from "@/constants/theme";
import { chipFor, type ChipSemantic } from "@/constants/design-tokens";
import { campaignAccentColor, campaignButtonStyle } from "@/utils/campaignTheme";
import { resolveLocationLabel } from "@/utils/locationHelpers";
import { AutoGrowingTextInput } from "./AutoGrowingTextInput";
import { LocationPickerRow } from "./LocationPickerRow";
import { CampaignLocation, CampaignSession, CampaignSessionInput, SessionStatus } from "@/services/campaignApi";
import { DateTimePickerField } from "@/components/ui/DateTimePickerField";
import { formatSessionDate } from "@/utils/sessionDate";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

interface CampaignSessionsProps {
  colors: ThemeColors;
  sessions: CampaignSession[];
  locations?: CampaignLocation[];
  isGm: boolean;
  busy?: boolean;
  onCreateSession?: (session: CampaignSessionInput) => void;
  onUpdateSession?: (sessionId: string, session: CampaignSessionInput) => void;
  onDeleteSession?: (sessionId: string) => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

const STATUS_LABELS: Record<SessionStatus, string> = {
  planned: "Planejada",
  active: "Em Andamento",
  completed: "Concluída",
};

export function CampaignSessions({
  colors,
  sessions,
  locations = [],
  isGm,
  busy = false,
  onCreateSession,
  onUpdateSession,
  onDeleteSession,
}: CampaignSessionsProps) {
  const styles = getStyles(colors);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sessionNumber, setSessionNumber] = useState<string>(String(sessions.length + 1));
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [status, setStatus] = useState<SessionStatus>("planned");
  const [locationId, setLocationId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  function resetForm() {
    setEditingId(null);
    setSessionNumber(String(sessions.length + 1));
    setTitle("");
    setSummary("");
    setScheduledAt("");
    setStatus("planned");
    setLocationId(null);
    setShowForm(false);
  }

  function handleStartEdit(session: CampaignSession) {
    setEditingId(session.id);
    setSessionNumber(String(session.sessionNumber));
    setTitle(session.title);
    setSummary(session.summary || "");
    setScheduledAt(session.scheduledAt || "");
    setStatus(session.status);
    setLocationId(session.locationId ?? null);
    setShowForm(true);
  }

  function handleSubmit() {
    const num = parseInt(sessionNumber, 10) || (sessions.length + 1);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const payload: CampaignSessionInput = {
      sessionNumber: num,
      title: trimmedTitle,
      summary: summary.trim(),
      scheduledAt: scheduledAt.trim() || null,
      status,
      locationId: locationId || null,
    };

    if (editingId && onUpdateSession) {
      onUpdateSession(editingId, payload);
    } else if (onCreateSession) {
      onCreateSession(payload);
    }
    resetForm();
  }

  // Status da sessão não tem cor própria: o chip resolve fill, ink e filete.
  // Ex-#4caf50 era um hex Material sem ink declarado.
  const STATUS_SEMANTIC: Record<SessionStatus, ChipSemantic> = {
    planned: "info",
    active: "primary",
    completed: "success",
  };
  const statusChip = (st: SessionStatus) => chipFor(colors, STATUS_SEMANTIC[st]);
  const canSubmit = !busy && title.trim();
  const accentColor = campaignAccentColor(colors, isGm);
  const actionBtn = campaignButtonStyle(colors, isGm, "solid");
  const submitBtn = campaignButtonStyle(colors, isGm, canSubmit ? "solid" : "disabled");

  return (
    <View style={styles.container}>
      {/* Cabeçalho da Seção */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderLeft}>
          <Ionicons name="calendar-outline" size={20} color={accentColor} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Linha do Tempo de Sessões</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Text style={[styles.countText, { color: colors.textSecondary }]}>{sessions.length}</Text>
          </View>
        </View>

        {isGm && !showForm && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setSessionNumber(String(sessions.length + 1));
              setShowForm(true);
            }}
            style={[styles.addButton, { backgroundColor: actionBtn.backgroundColor, borderColor: actionBtn.borderColor, borderWidth: 1 }, webPointer]}
          >
            <Ionicons name="add" size={16} color={actionBtn.color} />
            <Text style={[styles.addButtonText, { color: actionBtn.color }]}>Nova Sessão</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Formulário do Mestre (Criar / Editar) */}
      {isGm && showForm && (
        <View style={[styles.formCard, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? "Editar Sessão" : "Registrar Nova Sessão"}
          </Text>

          <View style={styles.formRow}>
            <View style={{ width: 90 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Número</Text>
              <TextInput
                value={sessionNumber}
                onChangeText={setSessionNumber}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Título da Sessão</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Ex: O Despertar na Taverna"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={{ flex: 1 }}>
              <DateTimePickerField
                colors={colors}
                value={scheduledAt}
                onChange={setScheduledAt}
                label="Data / Horário da Sessão"
              />
            </View>

            <View style={{ width: 140 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Status</Text>
              <View style={styles.statusButtonsRow}>
                {(["planned", "active", "completed"] as SessionStatus[]).map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStatus(st)}
                    style={[
                      styles.statusSelectPill,
                      status === st ? statusChip(st) : { backgroundColor: colors.surface, borderColor: colors.border },
                      webPointer,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusSelectText,
                        { color: status === st ? statusChip(st).color : colors.textSecondary },
                      ]}
                    >
                      {st === "planned" ? "Plan" : st === "active" ? "Ativ" : "Conc"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Resumo dos Acontecimentos / XP
          </Text>
          <AutoGrowingTextInput
            value={summary}
            minimumHeight={80}
            onChangeText={setSummary}
            placeholder="Anotações do que aconteceu na sessão, eventos principais, recompensas..."
            placeholderTextColor={colors.textSecondary}
            numberOfLines={4}
            style={[
              styles.input,
              styles.textArea,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
          />

          <LocationPickerRow
            colors={colors}
            locations={locations}
            selectedLocationId={locationId}
            onSelect={setLocationId}
          />

          <View style={styles.formActions}>
            <TouchableOpacity
              onPress={resetForm}
              style={[styles.secondaryButton, { borderColor: colors.border }, webPointer]}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={busy || !title.trim()}
              onPress={handleSubmit}
              style={[
                styles.primaryButton,
                { backgroundColor: submitBtn.backgroundColor, borderColor: submitBtn.borderColor, borderWidth: 1 },
                webPointer,
              ]}
            >
              <Text style={[styles.primaryButtonText, { color: submitBtn.color }]}>
                {editingId ? "Salvar Alterações" : "Criar Sessão"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Lista de Sessões */}
      {sessions.length === 0 ? (
        <View style={[styles.emptyContainer, { borderColor: colors.border }]}>
          <Ionicons name="calendar-outline" size={36} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Nenhuma sessão registrada nesta campanha ainda.
          </Text>
        </View>
      ) : (
        <View style={styles.sessionList}>
          {sessions.map((sess) => {
            const chip = statusChip(sess.status);
            return (
              <View
                key={sess.id}
                style={[
                  styles.sessionCard,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <View style={styles.sessionHeaderRow}>
                  <View style={styles.sessionTitleGroup}>
                    <View style={[styles.sessionBadge, { backgroundColor: actionBtn.backgroundColor, borderColor: actionBtn.borderColor, borderWidth: 1 }]}>
                      <Text style={[styles.sessionBadgeText, { color: actionBtn.color }]}>#{sess.sessionNumber}</Text>
                    </View>
                    <View>
                      <Text style={[styles.sessionItemTitle, { color: colors.text }]}>{sess.title}</Text>
                      {sess.scheduledAt && (
                        <Text style={[styles.sessionDate, { color: colors.textSecondary }]}>
                          📅 {formatSessionDate(sess.scheduledAt)}
                        </Text>
                      )}
                      {(() => {
                        const locLabel = resolveLocationLabel(sess.locationId, locations);
                        return locLabel ? (
                          <Text style={[styles.sessionDate, { color: accentColor }]}>
                            📍 {locLabel}
                          </Text>
                        ) : null;
                      })()}
                    </View>
                  </View>

                  <View style={styles.sessionRight}>
                    <View style={[styles.statusPill, chip]}>
                      <Text style={[styles.statusPillText, { color: chip.color }]}>
                        {STATUS_LABELS[sess.status]}
                      </Text>
                    </View>

                    {isGm && (
                      <View style={styles.actionIcons}>
                        <TouchableOpacity
                          accessibilityLabel="Editar sessão"
                          onPress={() => handleStartEdit(sess)}
                          style={[styles.iconBtn, webPointer]}
                        >
                          <Ionicons name="pencil-outline" size={16} color={accentColor} />
                        </TouchableOpacity>

                        {onDeleteSession && (
                          <TouchableOpacity
                            accessibilityLabel="Excluir sessão"
                            onPress={() => onDeleteSession(sess.id)}
                            style={[styles.iconBtn, webPointer]}
                          >
                            <Ionicons name="trash-outline" size={16} color={colors.error} />
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                </View>

                {sess.summary ? (
                  <Text style={[styles.sessionSummary, { color: colors.textSecondary }]}>
                    {sess.summary}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  countText: {
    fontSize: 12,
    fontWeight: "600",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: "bold",
  },
  formCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 12,
  },
  formRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  statusButtonsRow: {
    flexDirection: "row",
    gap: 4,
  },
  statusSelectPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
  },
  statusSelectText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 12,
  },
  secondaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  primaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: "bold",
  },
  emptyContainer: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 13,
    marginTop: 8,
  },
  sessionList: {
    gap: 10,
  },
  sessionCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  sessionHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  sessionTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  sessionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  sessionBadgeText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: "bold",
  },
  sessionItemTitle: {
    fontSize: 14,
    fontWeight: "bold",
  },
  sessionDate: {
    fontSize: 11,
    marginTop: 2,
  },
  sessionRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  actionIcons: {
    flexDirection: "row",
    gap: 4,
  },
  iconBtn: {
    padding: 4,
  },
  sessionSummary: {
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
});
