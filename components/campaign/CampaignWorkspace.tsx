import { ThemeColors } from "@/constants/theme";
import { chipFor, chipWith, gmButton } from "@/constants/design-tokens";
import { ActionButton } from "@/components/ui/ActionButton";
import {
  CampaignDetails,
  CampaignEncounter,
  CampaignEncounterInput,
  CampaignInvite,
  CampaignLocation,
  CampaignLocationInput,
  CampaignMember,
  CampaignNpc,
  CampaignNpcInput,
  CampaignQuest,
  CampaignQuestInput,
  CampaignSession,
  CampaignSessionInput,
  CampaignSummary,
  CampaignTable,
  CampaignTableInput,
  JournalEntry,
  JournalEntryInput,
} from "@/services/campaignApi";
import { CampaignJournalEditor, CampaignJournalList } from "./CampaignJournal";
import { CampaignSessions } from "./CampaignSessions";
import { CampaignQuests } from "./CampaignQuests";
import { CampaignEncounters } from "./CampaignEncounters";
import { CampaignNpcList } from "./CampaignNpcList";
import { CampaignLocations } from "./CampaignLocations";
import { CampaignTables } from "./CampaignTables";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from "react-native";

interface CampaignWorkspaceProps {
  colors: ThemeColors;
  campaigns: CampaignSummary[];
  selected: CampaignDetails | null;
  invite: CampaignInvite | null;
  name: string;
  busy: boolean;
  entries: JournalEntry[];
  draft: JournalEntryInput;
  editingEntry: boolean;
  sessions?: CampaignSession[];
  quests?: CampaignQuest[];
  encounters?: CampaignEncounter[];
  npcs?: CampaignNpc[];
  locations?: CampaignLocation[];
  tables?: CampaignTable[];
  preparationPanel?: React.ReactNode;
  draftsPanel?: React.ReactNode;
  renderNpcBestiaryLink?: (npc: CampaignNpc) => React.ReactNode;
  onNameChange: (name: string) => void;
  onCreate: () => void;
  onRefresh: () => void;
  onSelect: (id: string) => void;
  onInvite: () => void;
  onCopyInvite: () => void;
  onLogout: () => void;
  onStartCombat: () => void;
  onDraftChange: (draft: JournalEntryInput) => void;
  onSaveEntry: () => void;
  onEditEntry: (entry: JournalEntry) => void;
  onCancelEdit: () => void;
  onDeleteEntry?: (entry: JournalEntry) => void;
  onDeleteDraft?: () => void;
  onCreateSession?: (session: CampaignSessionInput) => void;
  onUpdateSession?: (sessionId: string, session: CampaignSessionInput) => void;
  onDeleteSession?: (sessionId: string) => void;
  onCreateQuest?: (quest: CampaignQuestInput) => void;
  onUpdateQuest?: (questId: string, quest: CampaignQuestInput) => void;
  onDeleteQuest?: (questId: string) => void;
  onInspectMember?: (member: CampaignMember) => void;
  onCreateEncounter?: (encounter: CampaignEncounterInput) => void;
  onUpdateEncounter?: (encounterId: string, encounter: CampaignEncounterInput) => void;
  onDeleteEncounter?: (encounterId: string) => void;
  onLaunchEncounter?: (encounterId: string) => void;
  onCreateNpc?: (npc: CampaignNpcInput) => void;
  onUpdateNpc?: (npcId: string, npc: CampaignNpcInput) => void;
  onDeleteNpc?: (npcId: string) => void;
  onCreateLocation?: (location: CampaignLocationInput) => void;
  onUpdateLocation?: (locationId: string, location: CampaignLocationInput) => void;
  onDeleteLocation?: (locationId: string) => void;
  onCreateTable?: (table: CampaignTableInput) => void;
  onUpdateTable?: (tableId: string, table: CampaignTableInput) => void;
  onDeleteTable?: (tableId: string) => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

// Botões do painel vêm do ActionButton compartilhado (components/ui), que resolve
// fill, ink e filete pela paleta ativa. Estado desabilitado não usa opacity.
/** Painel responsivo para preparar a campanha em desktop ou no celular. */
export function CampaignWorkspace(props: CampaignWorkspaceProps) {
  const { colors, campaigns, selected, invite, busy } = props;
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;
  const [tab, setTab] = useState<"members" | "sessions" | "quests" | "encounters" | "npcs" | "locations" | "tables" | "journal" | "preparation" | "drafts">("sessions");
  const [showCampaignSwitcher, setShowCampaignSwitcher] = useState(false);
  const styles = getStyles(colors);
  const gmChip = chipWith(colors, colors.gmAccent);
  const gmSolid = gmButton(colors, "solid");
  const playerChip = chipFor(colors, "secondary");

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {/* Barra Superior */}
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <View style={styles.topBarLeft}>
          <View style={[styles.roleBadge, gmChip]}>
            <Ionicons name="shield-half-outline" size={20} color={gmChip.color} />
            <Text style={[styles.roleBadgeText, { color: gmChip.color }]}>Mestre</Text>
          </View>
          <Text style={[styles.topBarTitle, { color: colors.text }]}>
            {selected ? selected.name : "Painel da Mesa"}
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {selected && (
            <ActionButton
              label={showCampaignSwitcher ? "Focar na Mesa" : "Outras Mesas"}
              icon="layers-outline"
              palette={colors}
              semantic="gm"
              onPress={() => setShowCampaignSwitcher(!showCampaignSwitcher)}
            />
          )}

          <ActionButton
            label="Sair da Mesa"
            icon="log-out-outline"
            palette={colors}
            semantic="error"
            disabled={busy}
            onPress={props.onLogout}
          />
        </View>
      </View>

      {/* Grid Principal Responsivo */}
      <View style={isDesktop && (showCampaignSwitcher || !selected) ? styles.columns : styles.stack}>
        {/* Coluna Esquerda: Criação e Lista (exibida apenas se solicitado ou se nenhuma mesa estiver ativa) */}
        {(showCampaignSwitcher || !selected) && (
          <View style={[styles.sidebar, isDesktop ? { width: 340 } : { width: "100%" }]}>
          {/* Card: Criar Campanha */}
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="add-circle-outline" size={18} color={colors.gmAccent} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Nova Campanha</Text>
            </View>

            <TextInput
              accessibilityLabel="Nome da campanha"
              value={props.name}
              onChangeText={props.onNameChange}
              placeholder="Ex: A Torre do Sol"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.inputBg,
                },
              ]}
            />

            <ActionButton
              label="Criar Campanha"
              icon="add-outline"
              disabled={busy || !props.name.trim()}
              palette={colors}
              semantic="gm"
              solid
              onPress={props.onCreate}
            />
          </View>

          {/* Card: Minhas Campanhas */}
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
            <View style={styles.cardHeaderBetween}>
              <View style={styles.cardHeader}>
                <Ionicons name="folder-outline" size={18} color={colors.gmAccent} />
                <Text style={[styles.cardTitle, { color: colors.text }]}>Minhas Campanhas</Text>
                <View style={[styles.countBadge, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                  <Text style={[styles.countText, { color: colors.textSecondary }]}>{campaigns.length}</Text>
                </View>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy}
                onPress={props.onRefresh}
                style={[styles.iconButton, { borderColor: colors.border, backgroundColor: colors.inputBg }, webPointer]}
              >
                <Ionicons name="refresh-outline" size={16} color={colors.text} />
              </TouchableOpacity>
            </View>

            {campaigns.length === 0 ? (
              <View style={[styles.emptyBox, { borderColor: colors.border }]}>
                <Ionicons name="file-tray-outline" size={24} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  Nenhuma campanha criada ainda.
                </Text>
              </View>
            ) : (
              <View style={styles.campaignList}>
                {campaigns.map((campaign) => {
                  const isSelected = selected?.id === campaign.id;
                  return (
                    <TouchableOpacity
                      key={campaign.id}
                      accessibilityRole="button"
                      disabled={busy}
                      onPress={() => props.onSelect(campaign.id)}
                      style={[
                        styles.campaignItem,
                        {
                          borderColor: isSelected ? colors.gmAccent : colors.border,
                          backgroundColor: isSelected ? colors.chipFill : colors.inputBg,
                          borderStyle: "solid",
                          borderLeftWidth: isSelected ? 4 : 1,
                        },
                        webPointer,
                      ]}
                    >
                      <View style={styles.campaignItemLeft}>
                        <Ionicons
                          name={isSelected ? "folder-open" : "folder"}
                          size={18}
                          color={isSelected ? colors.gmAccent : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.campaignName,
                            {
                              color: colors.text,
                              fontWeight: isSelected ? "bold" : "600",
                            },
                          ]}
                        >
                          {campaign.name}
                        </Text>
                      </View>
                      {isSelected && (
                        <View
                          style={[
                            styles.activePill,
                            {
                              backgroundColor: gmSolid.backgroundColor,
                              borderColor: gmSolid.borderColor,
                              borderWidth: 1,
                            },
                          ]}
                        >
                          <Text style={[styles.activePillText, { color: gmSolid.color }]}>Ativa</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>
        )}

        {/* Coluna Direita: Detalhes, Membros e Diário */}
        <View style={[styles.detail, { flex: 1 }]}>
          {!selected ? (
            <View
              style={[
                styles.panel,
                styles.placeholderCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="compass-outline" size={54} color={colors.textSecondary} />
              <Text style={[styles.placeholderTitle, { color: colors.text }]}>
                Selecione uma Campanha
              </Text>
              <Text style={[styles.placeholderSubtitle, { color: colors.textSecondary }]}>
                Escolha uma campanha na lista à esquerda ou crie uma nova para ver membros, gerar convites e iniciar o combate.
              </Text>
            </View>
          ) : (
            <View style={styles.detailContent}>
              {/* Card de Visão Geral da Campanha */}
              <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.campaignHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.campaignDetailTitle, { color: colors.text }]}>{selected.name}</Text>
                    <View style={styles.idRow}>
                      <Text style={[styles.idLabel, { color: colors.textSecondary }]}>ID da Campanha:</Text>
                      <Text selectable style={[styles.idValue, { color: colors.text }]}>
                        {selected.id}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Toolbar de Ações Rápidas */}
                <View style={styles.actionToolbar}>
                  <ActionButton
                    label="Abrir Combate da Campanha"
                    icon="flash-outline"
                    disabled={busy}
                    palette={colors}
                    semantic="gm"
                    solid
                    onPress={props.onStartCombat}
                  />

                  <ActionButton
                    label="Gerar Convite (24h)"
                    icon="ticket-outline"
                    disabled={busy}
                    palette={colors}
                    semantic="secondary"
                    solid
                    onPress={props.onInvite}
                  />
                </View>

                {/* Cartão de Convite Ativo */}
                {invite && (
                  <View style={[styles.inviteCard, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                    <View style={styles.inviteHeader}>
                      <Ionicons name="key-outline" size={18} color={colors.gmAccent} />
                      <Text style={[styles.inviteTitle, { color: colors.text }]}>Convite Gerado</Text>
                    </View>
                    <View style={styles.inviteCodeRow}>
                      <Text selectable style={[styles.inviteCode, { color: colors.gmAccent }]}>
                        {invite.code}
                      </Text>
                      <ActionButton
                        label="Copiar Código"
                        icon="copy-outline"
                        palette={colors}
                        semantic="gm"
                        solid
                        onPress={props.onCopyInvite}
                      />
                    </View>
                    <Text style={[styles.inviteExpiry, { color: colors.textSecondary }]}>
                      Expira em: {new Date(invite.expiresAt).toLocaleString("pt-BR")}
                    </Text>
                  </View>
                )}
              </View>

              {/* Barra de Abas da Campanha */}
              <View style={[styles.campaignTabsRow, { borderBottomColor: colors.border }]}>
                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "members" }}
                  onPress={() => setTab("members")}
                  style={[
                    styles.campaignTab,
                    tab === "members" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="people-outline"
                    size={16}
                    color={tab === "members" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "members" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Membros ({selected.members.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "sessions" }}
                  onPress={() => setTab("sessions")}
                  style={[
                    styles.campaignTab,
                    tab === "sessions" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={tab === "sessions" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "sessions" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Sessões ({props.sessions?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "quests" }}
                  onPress={() => setTab("quests")}
                  style={[
                    styles.campaignTab,
                    tab === "quests" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="flag-outline"
                    size={16}
                    color={tab === "quests" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "quests" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Missões ({props.quests?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "encounters" }}
                  onPress={() => setTab("encounters")}
                  style={[
                    styles.campaignTab,
                    tab === "encounters" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="flash-outline"
                    size={16}
                    color={tab === "encounters" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "encounters" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Encontros ({props.encounters?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "npcs" }}
                  onPress={() => setTab("npcs")}
                  style={[
                    styles.campaignTab,
                    tab === "npcs" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="person-add-outline"
                    size={16}
                    color={tab === "npcs" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "npcs" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    NPCs ({props.npcs?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "locations" }}
                  onPress={() => setTab("locations")}
                  style={[
                    styles.campaignTab,
                    tab === "locations" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="map-outline"
                    size={16}
                    color={tab === "locations" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "locations" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Regiões & Locais ({props.locations?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "tables" }}
                  onPress={() => setTab("tables")}
                  style={[
                    styles.campaignTab,
                    tab === "tables" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="grid-outline"
                    size={16}
                    color={tab === "tables" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "tables" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Tabelas ({props.tables?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === "journal" }}
                  onPress={() => setTab("journal")}
                  style={[
                    styles.campaignTab,
                    tab === "journal" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 },
                    webPointer,
                  ]}
                >
                  <Ionicons
                    name="book-outline"
                    size={16}
                    color={tab === "journal" ? colors.gmAccent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.campaignTabText,
                      { color: tab === "journal" ? colors.gmAccent : colors.textSecondary },
                    ]}
                  >
                    Diário ({props.entries.length})
                  </Text>
                </TouchableOpacity>
                {props.preparationPanel && (
                  <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: tab === "preparation" }}
                    onPress={() => setTab("preparation")}
                    style={[styles.campaignTab, tab === "preparation" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 }, webPointer]}>
                    <Ionicons name="key-outline" size={16} color={tab === "preparation" ? colors.gmAccent : colors.textSecondary} />
                    <Text style={[styles.campaignTabText, { color: tab === "preparation" ? colors.gmAccent : colors.textSecondary }]}>Agente</Text>
                  </TouchableOpacity>
                )}
                {props.draftsPanel && (
                  <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: tab === "drafts" }}
                    onPress={() => setTab("drafts")}
                    style={[styles.campaignTab, tab === "drafts" && { borderBottomColor: colors.gmAccent, borderBottomWidth: 3 }, webPointer]}>
                    <Ionicons name="document-text-outline" size={16} color={tab === "drafts" ? colors.gmAccent : colors.textSecondary} />
                    <Text style={[styles.campaignTabText, { color: tab === "drafts" ? colors.gmAccent : colors.textSecondary }]}>Rascunhos</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Aba: Membros da Mesa */}
              {tab === "preparation" && props.preparationPanel}
              {tab === "drafts" && props.draftsPanel}
              {tab === "members" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <View style={styles.cardHeader}>
                    <Ionicons name="people-outline" size={18} color={colors.gmAccent} />
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Membros da Mesa</Text>
                    <View style={[styles.countBadge, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                      <Text style={[styles.countText, { color: colors.textSecondary }]}>
                        {selected.members.length}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.memberList}>
                    {selected.members.map((member) => {
                      const isGm = member.role === "gm";
                      const hasSheet = Boolean(member.characterId || member.hasSheet);
                      return (
                        <View
                          key={member.id}
                          style={[
                            styles.memberCard,
                            { borderColor: colors.border, backgroundColor: colors.inputBg },
                          ]}
                        >
                          <View style={styles.memberLeft}>
                            <View
                              style={[
                                styles.memberAvatar,
                                { backgroundColor: isGm ? gmSolid.backgroundColor : colors.secondary },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.memberAvatarText,
                                  { color: isGm ? gmSolid.color : colors.onSecondary },
                                ]}
                              >
                                {member.name.slice(0, 2).toUpperCase()}
                              </Text>
                            </View>
                            <View>
                              <Text style={[styles.memberName, { color: colors.text }]}>{member.name}</Text>
                              <View style={styles.memberStatusRow}>
                                <View
                                  style={[
                                    styles.rolePill,
                                    isGm ? gmChip : playerChip,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.rolePillText,
                                      { color: (isGm ? gmChip : playerChip).color },
                                    ]}
                                  >
                                    {isGm ? "Mestre" : "Jogador"}
                                  </Text>
                                </View>
                                <Text style={[styles.sheetStatus, { color: colors.textSecondary }]}>
                                  {hasSheet ? "Ficha vinculada" : "Sem ficha vinculada"}
                                </Text>
                              </View>
                            </View>
                          </View>

                          {!isGm && hasSheet && props.onInspectMember && (
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={`Inspecionar ficha de ${member.name}`}
                              onPress={() => props.onInspectMember?.(member)}
                              style={[
                                styles.inspectButton,
                                {
                                  backgroundColor: gmSolid.backgroundColor,
                                  borderColor: gmSolid.borderColor,
                                  borderWidth: 1,
                                },
                                webPointer,
                              ]}
                            >
                              <Ionicons name="eye-outline" size={14} color={gmSolid.color} />
                              <Text style={[styles.inspectButtonText, { color: gmSolid.color }]}>Inspecionar Ficha</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Aba: Sessões */}
              {tab === "sessions" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignSessions
                    colors={colors}
                    sessions={props.sessions || []}
                    locations={props.locations || []}
                    isGm={true}
                    busy={busy}
                    onCreateSession={props.onCreateSession}
                    onUpdateSession={props.onUpdateSession}
                    onDeleteSession={props.onDeleteSession}
                  />
                </View>
              )}

              {/* Aba: Missões (Quests) */}
              {tab === "quests" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignQuests
                    colors={colors}
                    quests={props.quests || []}
                    locations={props.locations || []}
                    isGm={true}
                    busy={busy}
                    onCreateQuest={props.onCreateQuest}
                    onUpdateQuest={props.onUpdateQuest}
                    onDeleteQuest={props.onDeleteQuest}
                  />
                </View>
              )}

              {/* Aba: Encontros Pré-montados */}
              {tab === "encounters" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignEncounters
                    colors={colors}
                    encounters={props.encounters || []}
                    locations={props.locations || []}
                    busy={busy}
                    onCreateEncounter={props.onCreateEncounter}
                    onUpdateEncounter={props.onUpdateEncounter}
                    onDeleteEncounter={props.onDeleteEncounter}
                    onLaunchEncounter={props.onLaunchEncounter}
                  />
                </View>
              )}

              {/* Aba: Dossiê de NPCs */}
              {tab === "npcs" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignNpcList
                    colors={colors}
                    npcs={props.npcs || []}
                    members={selected.members}
                    locations={props.locations || []}
                    isGm={true}
                    busy={busy}
                    onCreateNpc={props.onCreateNpc}
                    onUpdateNpc={props.onUpdateNpc}
                    onDeleteNpc={props.onDeleteNpc}
                    renderBestiaryLink={props.renderNpcBestiaryLink}
                  />
                </View>
              )}

              {/* Aba: Regiões & Locais */}
              {tab === "locations" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignLocations
                    colors={colors}
                    locations={props.locations || []}
                    members={selected.members}
                    sessions={props.sessions || []}
                    encounters={props.encounters || []}
                    npcs={props.npcs || []}
                    quests={props.quests || []}
                    isGm={true}
                    busy={busy}
                    onCreateLocation={props.onCreateLocation}
                    onUpdateLocation={props.onUpdateLocation}
                    onDeleteLocation={props.onDeleteLocation}
                  />
                </View>
              )}

              {/* Aba: Tabelas */}
              {tab === "tables" && (
                <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 14 }]}>
                  <CampaignTables
                    colors={colors}
                    tables={props.tables || []}
                    locations={props.locations || []}
                    members={selected.members}
                    isGm={true}
                    busy={busy}
                    onCreateTable={props.onCreateTable}
                    onUpdateTable={props.onUpdateTable}
                    onDeleteTable={props.onDeleteTable}
                  />
                </View>
              )}

              {/* Aba: Diário */}
              {tab === "journal" && (
                <>
                  <CampaignJournalEditor
                    colors={colors}
                    isGm={true}
                    draft={props.draft}
                    editing={props.editingEntry}
                    busy={busy}
                    onChange={props.onDraftChange}
                    onSave={props.onSaveEntry}
                    onCancel={props.onCancelEdit}
                    onDelete={props.onDeleteDraft}
                  />

                  <CampaignJournalList
                    colors={colors}
                    isGm={true}
                    entries={props.entries}
                    onEdit={props.onEditEntry}
                    onDelete={props.onDeleteEntry}
                  />
                </>
              )}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 1240,
    alignSelf: "center",
    padding: 16,
    gap: 16,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
    borderBottomWidth: 1,
    flexWrap: "wrap",
    gap: 12,
  },
  topBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  topBarTitle: {
    fontSize: 22,
    fontWeight: "bold",
  },
  columns: {
    flexDirection: "row",
    gap: 16,
    alignItems: "flex-start",
  },
  stack: {
    gap: 16,
  },
  sidebar: {},
  panel: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    ...Platform.select({
      web: {
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
      },
      default: {
        elevation: 2,
      },
    }),
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  cardHeaderBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  countBadge: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  countText: {
    fontSize: 11,
    fontWeight: "600",
  },
  iconButton: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 6,
    minHeight: 44,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 15,
  },
  button: {
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  buttonText: {
    fontWeight: "bold",
    fontSize: 14,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 10,
    padding: 18,
    alignItems: "center",
    gap: 6,
  },
  emptyText: {
    fontSize: 13,
  },
  campaignList: {
    gap: 8,
  },
  campaignItem: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  campaignItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  campaignName: {
    fontSize: 15,
    flexShrink: 1,
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  detail: {},
  placeholderCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 12,
    borderStyle: "dashed",
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  placeholderSubtitle: {
    fontSize: 14,
    textAlign: "center",
    maxWidth: 420,
    lineHeight: 22,
  },
  detailContent: {
    gap: 4,
  },
  campaignHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  campaignDetailTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 4,
  },
  idRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  idLabel: {
    fontSize: 12,
  },
  idValue: {
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  actionToolbar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  inviteCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 14,
    gap: 8,
  },
  inviteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  inviteTitle: {
    fontSize: 14,
    fontWeight: "bold",
  },
  inviteCodeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  inviteCode: {
    fontSize: 22,
    fontWeight: "bold",
    letterSpacing: 2,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  inviteExpiry: {
    fontSize: 12,
  },
  memberList: {
    gap: 8,
  },
  memberCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  memberLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  memberAvatarText: {
    fontWeight: "bold",
    fontSize: 13,
  },
  memberName: {
    fontSize: 15,
    fontWeight: "bold",
  },
  memberStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  rolePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  sheetStatus: {
    fontSize: 12,
  },
  campaignTabsRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    marginTop: 16,
    gap: 8,
    flexWrap: "wrap",
  },
  campaignTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  campaignTabText: {
    fontSize: 13,
    fontWeight: "600",
  },
  inspectButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  inspectButtonText: {
    fontSize: 11,
    fontWeight: "bold",
  },
});
