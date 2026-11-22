export type CampaignRole = "gm" | "player";

export interface CampaignSummary {
  id: string;
  name: string;
  role: CampaignRole;
  characterId?: string | null;
}

export interface CampaignMember {
  id: string;
  name: string;
  role: CampaignRole;
  characterId: string | null;
  hasSheet?: boolean;
}

export interface CampaignDetails extends CampaignSummary {
  members: CampaignMember[];
}

export interface CampaignInvite {
  code: string;
  expiresAt: string;
}

export interface PreparationSourceRef { sourceId: string; revision: number }
export interface PreparationDraftSummary {
  id: string;
  campaignId: string;
  kind: "session" | "encounter" | "npc" | "quest";
  title: string;
  status: "draft" | "approved" | "rejected";
  revision: number;
  targetId: string | null;
  uncertainties: string[];
  sourceRefs: PreparationSourceRef[];
  warnings: string[];
}
export interface PreparationDraft extends PreparationDraftSummary {
  payload: Record<string, unknown>;
  application: { applicationId: string; recordId: string; action: string; draftRevision: number } | null;
  possibleTargets: { id: string; kind: string; label: string }[];
}
export interface PreparationSourceRevision {
  sourceId: string; revision: number; title: string; relativePath: string; content: string;
}
export interface DraftApplicationInput {
  expectedRevision: number; idempotencyKey: string; acknowledgePlayerVisibility: boolean;
}
export interface DraftApplicationResult {
  draftId: string; draftRevision: number; recordId: string; action: string; applicationId: string;
}

export interface PreparationToken {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface IssuedPreparationToken extends PreparationToken {
  campaignId: string;
  token: string;
}

export interface JournalEntryInput {
  title: string;
  body: string;
  visibility: "gm" | "party";
}

export interface JournalEntry extends JournalEntryInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type CompendiumVisibility = "gm" | "party" | "selected";

export interface CampaignCompendiumInput {
  slug?: string;
  kind: "fauna" | "flora";
  name: string;
  subtitle?: string;
  region?: string;
  subtype?: string;
  dangerLabel?: string;
  materialLabel?: string;
  lore?: string;
  image?: string | null;
  visibility?: CompendiumVisibility;
  visibleToMemberIds?: string[];
  combatTemplateId?: string | null;
}

export interface CampaignCompendiumEntry extends CampaignCompendiumInput {
  id: string;
  campaignId: string;
  visibility: CompendiumVisibility;
  playerNote: string;
  updatedAt: string;
}

export type SessionStatus = "planned" | "active" | "completed";

export interface CampaignSessionInput {
  sessionNumber: number;
  title: string;
  summary?: string;
  scheduledAt?: string | null;
  status: SessionStatus;
  locationId?: string | null;
}

export interface CampaignSession extends CampaignSessionInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export type QuestStatus = "active" | "completed" | "failed";
export type QuestVisibility = "party" | "gm";

export interface CampaignQuestInput {
  title: string;
  description?: string;
  reward?: string;
  visibility: QuestVisibility;
  status: QuestStatus;
  locationId?: string | null;
}

export interface CampaignQuest extends CampaignQuestInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export type EncounterStatus = "planned" | "ready" | "completed";

export interface CampaignEncounterMonster {
  name: string;
  count: number;
  hp?: number;
  ac?: number;
  initiativeBonus?: number;
  attributes?: Record<string, any>;
  weapons?: any;
  skills?: import("@/types/rpg").Skill[];
  stances?: import("@/types/rpg").Stance[];
  bestiarySnapshot?: import("@/types/rpg").NpcTemplate;
}

export interface CampaignEncounterInput {
  name: string;
  description?: string;
  tactics?: string;
  rewards?: string;
  status: EncounterStatus;
  monstersData: CampaignEncounterMonster[];
  locationId?: string | null;
}

export interface CampaignEncounter extends CampaignEncounterInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export interface LaunchEncounterResult {
  status: string;
  encounterId: string;
  combatantsAdded: number;
}

export type NpcAttitude = "friendly" | "neutral" | "hostile" | "unknown";
export type NpcVisibility = "party" | "gm" | "selected";

export interface CampaignNpcInput {
  name: string;
  role?: string;
  attitude: NpcAttitude;
  description?: string;
  gmNotes?: string;
  combatData?: any;
  visibility: NpcVisibility;
  visibleToMemberIds?: string[];
  locationId?: string | null;
}

export interface CampaignNpc extends CampaignNpcInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export type LocationKind = "region" | "location";
export type LocationVisibility = "party" | "gm" | "selected";

export interface CampaignLocationInput {
  name: string;
  kind: LocationKind;
  parentId?: string | null;
  description?: string;
  gmNotes?: string;
  image?: string | null;
  visibility: LocationVisibility;
  visibleToMemberIds?: string[];
}

export interface CampaignLocation extends CampaignLocationInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export type CampaignTableKind = "roll" | "reference";

export interface CampaignTableRow {
  id: string;
  min?: number | null;
  max?: number | null;
  cells: string[];
}

export interface CampaignTableInput {
  title: string;
  kind: CampaignTableKind;
  category?: string;
  diceFormula?: string | null;
  description?: string;
  gmNotes?: string;
  columns: string[];
  rows: CampaignTableRow[];
  locationId?: string | null;
  visibility: LocationVisibility;
  visibleToMemberIds?: string[];
}

export interface CampaignTable extends CampaignTableInput {
  id: string;
  campaignId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberSheetResponse {
  characterId: string | null;
  characterData: any | null;
}

export interface NpcTemplateInput {
  id?: string;
  name: string;
  level?: number;
  templateData: any;
  updatedAt?: string;
}

export interface NpcTemplateItem extends NpcTemplateInput {
  id: string;
  userId?: string;
  createdAt?: string;
  updatedAt: string;
}

export interface CampaignApiOptions {
  baseUrl: string;
  getAccessToken: () => string | Promise<string>;
  fetcher?: typeof fetch;
}

export interface AuthApiOptions {
  baseUrl: string;
  fetcher?: typeof fetch;
}

export interface AuthToken {
  accessToken: string;
}

export class CampaignApiError extends Error {
  constructor(public readonly status: number) {
    super(status === 401 ? "Autenticação necessária para acessar campanhas." :
      `Falha na operação de campanha (HTTP ${status}).`);
    this.name = "CampaignApiError";
  }
}

function requiredText(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} não pode ser vazio.`);
  return normalized;
}

function isLocalOrPrivateHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized === "::1" ||
    normalized.startsWith("fe80:") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd")
  ) {
    return true;
  }

  const ipv4Match = normalized.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr, cStr, dStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    const c = Number(cStr);
    const d = Number(dStr);
    if (a > 255 || b > 255 || c > 255 || d > 255) return false;

    if (a === 127) return true;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
  }

  return false;
}

function apiOrigin(baseUrl: string): string {
  const url = new URL(baseUrl);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("URL da API deve ser HTTP(S) e não conter credenciais, query ou fragmento.");
  }
  if (url.protocol === "http:" && !isLocalOrPrivateHost(url.hostname)) {
    throw new Error("HTTPS é obrigatório fora de redes locais ou privadas.");
  }
  return url.toString().replace(/\/$/, "");
}

function campaignPath(id: string): string {
  return `/campaigns/${encodeURIComponent(requiredText(id, "ID da campanha"))}`;
}

function preparationTokenLabel(label: string): string {
  const clean = label.trim();
  if (clean.length > 80) throw new Error("O rótulo deve ter no máximo 80 caracteres.");
  return clean;
}

/** Cria o cliente para a API de campanhas, com token fornecido pela camada de autenticação. */
export function createCampaignApi({ baseUrl, getAccessToken, fetcher = fetch }: CampaignApiOptions) {
  const origin = apiOrigin(baseUrl);

  async function request<T>(path: string, method = "GET", body?: object): Promise<T> {
    const token = requiredText(await getAccessToken(), "Token de autenticação");
    const response = await fetcher(`${origin}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new CampaignApiError(response.status);
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  return {
    listPreparationDrafts: (campaignId: string, cursor?: string | null) => request<{
      items: PreparationDraftSummary[]; nextCursor: string | null;
    }>(`${campaignPath(campaignId)}/preparation/drafts?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`),
    readPreparationDraft: (campaignId: string, draftId: string) => request<PreparationDraft>(
      `${campaignPath(campaignId)}/preparation/drafts/${encodeURIComponent(requiredText(draftId, "ID do rascunho"))}`,
    ),
    readPreparationSource: (campaignId: string, sourceId: string, revision: number) => request<PreparationSourceRevision>(
      `${campaignPath(campaignId)}/preparation/sources/${encodeURIComponent(requiredText(sourceId, "ID da fonte"))}/revisions/${revision}`,
    ),
    applyPreparationDraft: (campaignId: string, draftId: string, input: DraftApplicationInput) => request<DraftApplicationResult>(
      `${campaignPath(campaignId)}/preparation/drafts/${encodeURIComponent(requiredText(draftId, "ID do rascunho"))}/apply`, "POST", input,
    ),
    listPreparationTokens: (campaignId: string) => request<{ items: PreparationToken[] }>(
      `${campaignPath(campaignId)}/preparation/tokens`,
    ),
    issuePreparationToken: (campaignId: string, label: string) => request<IssuedPreparationToken>(
      `${campaignPath(campaignId)}/preparation/tokens`, "POST", { label: preparationTokenLabel(label) },
    ),
    revokePreparationToken: (campaignId: string, tokenId: string) => request<PreparationToken>(
      `${campaignPath(campaignId)}/preparation/tokens/${encodeURIComponent(requiredText(tokenId, "ID da credencial"))}`,
      "DELETE",
    ),
    logout: () => request<void>("/auth/logout", "POST"),
    createCampaign: (name: string) => request<CampaignSummary>(
      "/campaigns", "POST", { name: requiredText(name, "Nome da campanha") },
    ),
    listCampaigns: () => request<CampaignSummary[]>("/campaigns"),
    getCampaign: (id: string) => request<CampaignDetails>(campaignPath(id)),
    createInvite: (id: string) => request<CampaignInvite>(`${campaignPath(id)}/invites`, "POST"),
    joinCampaign: (inviteCode: string) => request<CampaignSummary>(
      "/campaigns/join", "POST", { inviteCode: requiredText(inviteCode, "Código do convite") },
    ),
    linkCharacter: (campaignId: string, characterId: string, characterData?: object) => request<CampaignSummary>(
      `${campaignPath(campaignId)}/character`, "PUT", {
        characterId: requiredText(characterId, "ID do personagem"),
        ...(characterData ? { characterData } : {}),
      },
    ),
    syncCharacterSheet: (campaignId: string, characterData: object) => request<CampaignSummary>(
      `${campaignPath(campaignId)}/character/sheet`, "PUT", { characterData },
    ),
    getMemberSheet: (campaignId: string, memberId: string) => request<MemberSheetResponse>(
      `${campaignPath(campaignId)}/members/${encodeURIComponent(requiredText(memberId, "ID do membro"))}/sheet`,
    ),
    unlinkCharacter: (campaignId: string) => request<CampaignSummary>(
      `${campaignPath(campaignId)}/character`, "DELETE",
    ),
    listSessions: (campaignId: string) => request<CampaignSession[]>(`${campaignPath(campaignId)}/sessions`),
    createSession: (campaignId: string, session: CampaignSessionInput) => request<CampaignSession>(
      `${campaignPath(campaignId)}/sessions`, "POST", session,
    ),
    updateSession: (campaignId: string, sessionId: string, session: CampaignSessionInput) => request<CampaignSession>(
      `${campaignPath(campaignId)}/sessions/${encodeURIComponent(requiredText(sessionId, "ID da sessão"))}`, "PUT", session,
    ),
    deleteSession: (campaignId: string, sessionId: string) => request<void>(
      `${campaignPath(campaignId)}/sessions/${encodeURIComponent(requiredText(sessionId, "ID da sessão"))}`, "DELETE",
    ),
    listQuests: (campaignId: string) => request<CampaignQuest[]>(`${campaignPath(campaignId)}/quests`),
    createQuest: (campaignId: string, quest: CampaignQuestInput) => request<CampaignQuest>(
      `${campaignPath(campaignId)}/quests`, "POST", quest,
    ),
    updateQuest: (campaignId: string, questId: string, quest: CampaignQuestInput) => request<CampaignQuest>(
      `${campaignPath(campaignId)}/quests/${encodeURIComponent(requiredText(questId, "ID da missão"))}`, "PUT", quest,
    ),
    deleteQuest: (campaignId: string, questId: string) => request<void>(
      `${campaignPath(campaignId)}/quests/${encodeURIComponent(requiredText(questId, "ID da missão"))}`, "DELETE",
    ),
    listEntries: (campaignId: string) => request<JournalEntry[]>(`${campaignPath(campaignId)}/entries`),
    createEntry: (campaignId: string, entry: JournalEntryInput) => request<JournalEntry>(
      `${campaignPath(campaignId)}/entries`, "POST", entry,
    ),
    updateEntry: (campaignId: string, entryId: string, entry: JournalEntryInput) => request<JournalEntry>(
      `${campaignPath(campaignId)}/entries/${encodeURIComponent(requiredText(entryId, "ID da nota"))}`, "PUT", entry,
    ),
    deleteEntry: (campaignId: string, entryId: string) => request<void>(
      `${campaignPath(campaignId)}/entries/${encodeURIComponent(requiredText(entryId, "ID da nota"))}`, "DELETE",
    ),
    listEncounters: (campaignId: string) => request<CampaignEncounter[]>(`${campaignPath(campaignId)}/encounters`),
    createEncounter: (campaignId: string, encounter: CampaignEncounterInput) => request<CampaignEncounter>(
      `${campaignPath(campaignId)}/encounters`, "POST", encounter,
    ),
    updateEncounter: (campaignId: string, encounterId: string, encounter: CampaignEncounterInput) => request<CampaignEncounter>(
      `${campaignPath(campaignId)}/encounters/${encodeURIComponent(requiredText(encounterId, "ID do encontro"))}`, "PUT", encounter,
    ),
    deleteEncounter: (campaignId: string, encounterId: string) => request<void>(
      `${campaignPath(campaignId)}/encounters/${encodeURIComponent(requiredText(encounterId, "ID do encontro"))}`, "DELETE",
    ),
    launchEncounter: (campaignId: string, encounterId: string) => request<LaunchEncounterResult>(
      `${campaignPath(campaignId)}/encounters/${encodeURIComponent(requiredText(encounterId, "ID do encontro"))}/launch`, "POST", {},
    ),
    listNpcs: (campaignId: string) => request<CampaignNpc[]>(`${campaignPath(campaignId)}/npcs`),
    getNpcBestiaryLink: (campaignId: string, npcId: string) => request<{ templateId: string | null }>(
      `${campaignPath(campaignId)}/npcs/${encodeURIComponent(requiredText(npcId, "ID do NPC"))}/bestiary-link`,
    ),
    setNpcBestiaryLink: (campaignId: string, npcId: string, templateId: string | null) => request<{ templateId: string | null }>(
      `${campaignPath(campaignId)}/npcs/${encodeURIComponent(requiredText(npcId, "ID do NPC"))}/bestiary-link`, "PUT", { templateId },
    ),
    createNpc: (campaignId: string, npc: CampaignNpcInput) => request<CampaignNpc>(
      `${campaignPath(campaignId)}/npcs`, "POST", npc,
    ),
    updateNpc: (campaignId: string, npcId: string, npc: CampaignNpcInput) => request<CampaignNpc>(
      `${campaignPath(campaignId)}/npcs/${encodeURIComponent(requiredText(npcId, "ID do NPC"))}`, "PUT", npc,
    ),
    deleteNpc: (campaignId: string, npcId: string) => request<void>(
      `${campaignPath(campaignId)}/npcs/${encodeURIComponent(requiredText(npcId, "ID do NPC"))}`, "DELETE",
    ),
    listLocations: (campaignId: string) => request<CampaignLocation[]>(`${campaignPath(campaignId)}/locations`),
    createLocation: (campaignId: string, location: CampaignLocationInput) => request<CampaignLocation>(
      `${campaignPath(campaignId)}/locations`, "POST", location,
    ),
    updateLocation: (campaignId: string, locationId: string, location: CampaignLocationInput) => request<CampaignLocation>(
      `${campaignPath(campaignId)}/locations/${encodeURIComponent(requiredText(locationId, "ID da localidade"))}`, "PUT", location,
    ),
    deleteLocation: (campaignId: string, locationId: string) => request<void>(
      `${campaignPath(campaignId)}/locations/${encodeURIComponent(requiredText(locationId, "ID da localidade"))}`, "DELETE",
    ),
    listTables: (campaignId: string) => request<CampaignTable[]>(`${campaignPath(campaignId)}/tables`),
    createTable: (campaignId: string, table: CampaignTableInput) => request<CampaignTable>(
      `${campaignPath(campaignId)}/tables`, "POST", table,
    ),
    updateTable: (campaignId: string, tableId: string, table: CampaignTableInput) => request<CampaignTable>(
      `${campaignPath(campaignId)}/tables/${encodeURIComponent(requiredText(tableId, "ID da tabela"))}`, "PUT", table,
    ),
    deleteTable: (campaignId: string, tableId: string) => request<void>(
      `${campaignPath(campaignId)}/tables/${encodeURIComponent(requiredText(tableId, "ID da tabela"))}`, "DELETE",
    ),
    listNpcTemplates: () => request<NpcTemplateItem[]>("/npc-library"),
    createNpcTemplate: (template: NpcTemplateInput) => request<NpcTemplateItem>(
      "/npc-library", "POST", template,
    ),
    updateNpcTemplate: (id: string, template: NpcTemplateInput) => request<NpcTemplateItem>(
      `/npc-library/${encodeURIComponent(requiredText(id, "ID do Template"))}`, "PUT", template,
    ),
    deleteNpcTemplate: (id: string) => request<void>(
      `/npc-library/${encodeURIComponent(requiredText(id, "ID do Template"))}`, "DELETE",
    ),
    syncNpcTemplates: (templates: NpcTemplateInput[]) => request<NpcTemplateItem[]>(
      "/npc-library/sync", "POST", { templates },
    ),
    listCompendium: (campaignId: string) => request<CampaignCompendiumEntry[]>(
      `${campaignPath(campaignId)}/compendium`,
    ),
    saveCompendiumEntry: (campaignId: string, input: CampaignCompendiumInput) =>
      request<CampaignCompendiumEntry>(`${campaignPath(campaignId)}/compendium`, "POST", input),
    updateCompendiumEntry: (
      campaignId: string,
      entryId: string,
      input: CampaignCompendiumInput,
    ) => request<CampaignCompendiumEntry>(
      `${campaignPath(campaignId)}/compendium/${encodeURIComponent(requiredText(entryId, "ID do Compêndio"))}`,
      "PATCH",
      input,
    ),
    deleteCompendiumEntry: (campaignId: string, entryId: string) => request<void>(
      `${campaignPath(campaignId)}/compendium/${encodeURIComponent(requiredText(entryId, "ID do Compêndio"))}`,
      "DELETE",
    ),
    saveCompendiumNote: (campaignId: string, entryId: string, note: string) =>
      request<{ entryId: string; note: string; updatedAt: string }>(
        `${campaignPath(campaignId)}/compendium/${encodeURIComponent(requiredText(entryId, "ID do Compêndio"))}/notes`,
        "PUT",
        { note },
      ),
  };
}

/** Registro/login retornam token; armazenamento seguro fica a cargo do chamador. */
export function createAuthApi({ baseUrl, fetcher = fetch }: AuthApiOptions) {
  const origin = apiOrigin(baseUrl);

  async function send(path: string, body: object): Promise<AuthToken> {
    const response = await fetcher(`${origin}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new CampaignApiError(response.status);
    return response.json() as Promise<AuthToken>;
  }

  return {
    tableLogin: (name: string, pin: string) => send("/auth/table-login", {
      name: requiredText(name, "Nome"), pin,
    }),
    register: (email: string, displayName: string, password: string) => send("/auth/register", {
      email: requiredText(email, "Email"),
      displayName: requiredText(displayName, "Nome"), password,
    }),
    login: (email: string, password: string) => send("/auth/login", {
      email: requiredText(email, "Email"), password,
    }),
  };
}
