// src/types/rpg.ts

export type AttributeName =
  | "Constituição"
  | "Força"
  | "Carisma"
  | "Sabedoria"
  | "Inteligência"
  | "Destreza";

export type CharacterClass =
  | "Guerreiro"
  | "Corsário"
  | "Vanguarda"
  | "Mago"
  | "Apóstata"
  | "Atirador"
  | "Orador";

export const MAGIC_CLASSES: CharacterClass[] = ["Mago", "Apóstata", "Orador"];

export const ALL_CLASSES: CharacterClass[] = [
  "Guerreiro",
  "Corsário",
  "Vanguarda",
  "Mago",
  "Apóstata",
  "Atirador",
  "Orador",
];

export interface Attribute {
  name: AttributeName;
  value: number;
  modifier: number; // Ex: (Valor - 10) / 2
}

export type Attributes = Record<AttributeName, Attribute>;

export type ActionType =
  | "Padrão"
  | "Movimento"
  | "Reação"
  | "Completa"
  | "Livre"
  | "Ação Bônus"
  | "Ação Lendária";

export interface Skill {
  id: string;
  name: string;
  level: number;
  cost: number;
  actionType: ActionType;
  description: string;

  usesWeaponDamage?: boolean;
  weaponType?: "melee" | "ranged" | "any"; // <--- NOVO CAMPO IMPORTANTE
  /** A habilidade dispara e gasta munição. Ausente: deduzido do texto (dados antigos). */
  spendsAmmo?: boolean;
  bonusDamage?: string;
  damageType?: string;

  isHealing?: boolean;
  healFormula?: string;

  isBuff?: boolean;
  buffEffect?: string;
  legendaryCost?: number;

  saveRequest?: {
    attribute: string;
    effect: string;
  };
}

export interface StanceManeuverConfig {
  activatable: boolean;
  focusCost: number;
  actionType: ActionType;
  opensAttackModal?: boolean;
  weaponType?: "melee" | "ranged" | "any";
  /** A manobra dispara e gasta munição. Ausente: deduzido do texto (dados antigos). */
  spendsAmmo?: boolean;
}

export interface Stance {
  id: string;
  name: string;
  benefit: string; // Benefício
  restriction: string; // Restrição
  maneuver: string; // Manobra de Postura
  maneuverConfig?: StanceManeuverConfig;
  recovery?: string; // Recuperação (Opcional)
  acBonus?: number;
  acAttribute?: AttributeName;
}

// --- SISTEMA DE CONDIÇÕES ---
export type ConditionName =
  | "Cego"
  | "Surdo"
  | "Prostrado"
  | "Confuso"
  | "Amedrontado"
  | "Intimidado"
  | "Incapacitado"
  | "Paralisado"
  | "Envenenado"
  | "Agarrado"
  | "Lento"
  | "Atordoado";

export interface ActiveCondition {
  id: string; // ID único da aplicação da condição
  name: ConditionName;
  appliedAtTurn: number; // Turno em que foi aplicada (para controle de duração)
  durationTurns?: number; // Quantos turnos resta (undefined = permanente até remoção manual)
  sourceId: string; // ID do combatente que aplicou
  description: string; // Efeito mecânico (ex: "Desvantagem em ataques e testes de Percepção")
}

export type ItemType = "consumable" | "equipment" | "key";

export type SupplyKind =
  | "ration"
  | "water"
  | "arrow"
  | "bolt"
  | "powder"
  | "bullet"
  | "backpack"; // Mochila de Couro: sem ela, a Carga Máxima cai pela metade.

/** "firearm" gasta pólvora e bala. */
export type AmmoType = "arrow" | "bolt" | "firearm";

export interface Item {
  /** Mantimento ou munição. Ausente: deduzido pelo nome. "none": não conta. */
  supply?: SupplyKind | "none";
  id: string;
  name: string;
  image?: string;
  description?: string;
  quantity: number;
  type: ItemType;
  weight: number;
}

export interface EquipmentItem {
  damageIncludesAttribute?: boolean;
  /** Munição da arma. Ausente: deduzida pelo nome. "none": não gasta. */
  ammoType?: AmmoType | "none";
  name: string;
  image?: string;

  // --- NOVOS CAMPOS PARA AUTOMAÇÃO ---
  damage?: string; // Ex: "1d8", "2d6". Opcional (Escudo não tem)
  damageType?: string; // Ex: "Cortante", "Perfurante"
  range?: string; // Ex: "18m", "9/18m" ou "Corpo a Corpo"

  // Mantemos 'stats' para propriedades textuais (Ex: "Leve, Finesse")
  stats?: string;

  defense?: number; // Para Armaduras e Escudos
  description?: string;
  weight: number;
}

export interface Spell {
  id: string;
  name: string;
  school: string;
  circle: number;
  description: string;
  effect: string;
  cost: number;

  // Novos campos para automação:
  isAttack: boolean; // Abre modal de ataque?
  damageFormula?: string; // Ex: "2d6"
  actionType: ActionType;

  isHealing?: boolean; // Identifica se é magia de cura
  healFormula?: string; // Ex: "1d8", "2d4+2"
  requiredRace?: string; // Nova propriedade para restrição de raça
}

interface Ancestry {
  id: string;
  name: string;
  traitName: string;
  traitDescription: string;
}

interface Origin {
  id: string;
  name: string;
  culturalTrait: string;
  heritage: string;
  languages: string[];
}

export interface ProficiencyChange {
  name: string;
  description: string;
  mechanicType?: "armor" | "weapon_damage" | "immunity" | "passive";
  mechanicValue?: number | string;
}

export interface Specialization {
  id: string;
  name: string;
  classRequired: CharacterClass;
  description: string;
  newStances: Stance[];
  proficiencyChanges: ProficiencyChange[];
}

export type FeatCategory = "Geral" | "Marcial" | "Social" | "Mágico";

export interface Feat {
  id: string;
  name: string;
  category: FeatCategory;
  objective: string; // O que o jogador tem que fazer
  benefit: string; // A recompensa mecânica
  prerequisite?: string;
  slotLevel?: number | null;
  attributeChoices?: AttributeName[];
  manualBenefits?: boolean; // Fichas antigas podem já incluir ajustes manuais.
}

// Façanhas customizadas (preenchidas pelo jogador)
export interface CustomFeat {
  id: string;
  name: string;
  category: string;
  benefit: string;
}

export type ProficiencyLevel = 0 | 1 | 2 | 3; // 0: Nenhum, 1: Treinado, 2: Especialista, 3: Expert

export interface CharacterSkill {
  name: string;
  attribute: AttributeName;
  level: ProficiencyLevel; // O nível atual de treinamento
}

export interface Character {
  sheetId?: string; // Identidade estável da ficha; não é o ID do combatente.
  // Livro de Regras, Descanso Longo: cada descanso com ração e água reduz 1 nível.
  exhaustionLevel?: number;
  lastLongRestAt?: string; // ISO; o app não tem relógio do jogo (regra das 24h).
  name: string;
  level: number;
  image?: string;

  class?: CharacterClass;

  ancestry?: Ancestry;

  culturalOrigin?: Origin;

  stats: {
    hp: { current: number; max: number };
    focus: { current: number; max: number };
  };

  attributes: Record<AttributeName, Attribute>;

  stances: Stance[];

  currentStanceIndex: number;

  skills: Skill[];
  spells: Spell[];

  equipment: {
    meleeWeapon: EquipmentItem;
    rangedWeapon: EquipmentItem;
    armor: EquipmentItem;
    shield: EquipmentItem;
  };

  backpack: Item[];
  grimoire?: Spell[];
  silver: number;
  backstory: string;
  trainedSkills: string[];

  deathSaves: {
    successes: number;
    failures: number;
  };
  legendaryActionsMax?: number;
  legendaryActionsRemaining?: number;

  turnActions: {
    standard: boolean;
    bonus: boolean;
    reaction: boolean;
  };
  specialization?: Specialization | null;
  feats: Feat[]; // Façanhas já desbloqueadas
  featBonuses?: { attributes: Partial<Record<AttributeName, number>>; hp: number };

  // Façanhas customizadas
  factionFeat?: CustomFeat | null; // Façanha Faccional
  specialFeat?: CustomFeat | null; // Façanha Especial

  // Pet / Monstro Companheiro
  pet?: Pet | null;
}

// --- PET / MONSTRO COMPANHEIRO ---
export interface Pet {
  id: string;
  name: string;
  image?: string;

  level: number;
  species: string; // Ex: "Lobo Sombrio", "Golem de Pedra"

  // Consumo por descanso longo, definido pelo jogador (ausente = não consome).
  rationsPerRest?: number;
  waterPerRest?: number;
  exhaustionLevel?: number;

  maxHp: number;
  armorClass: number;
  maxFocus: number;

  attributes: Record<AttributeName, Attribute>;

  stances: Stance[];
  skills: Skill[];
  spells: Spell[];

  initiativeBonus: number;
  speed: string;
  weapons?: {
    melee?: CombatWeaponData;
    ranged?: CombatWeaponData;
  };
}

export interface NpcPhase {
  name?: string;
  image?: string;
  maxHp?: number; // Se redefinir a vida total
  armorClass?: number;
  stances?: Stance[];
  skills?: Skill[];
  weapons?: {
    melee?: CombatWeaponData;
    ranged?: CombatWeaponData;
  };
}

export interface CombatWeaponData {
  name: string;
  damage: string; // "1d8", "2d6"
  attribute: AttributeName; // "Força" ou "Destreza"
  attackBonus: number;
  range: string; // "Corpo a Corpo" ou "30m"
  damageBonus?: number;
  damageIncludesAttribute?: boolean | null;
}

export interface Combatant {
  sheetId?: string; // Ficha persistente vinculada à campanha (somente jogadores).
  /** Exaustão (0-6) e categoria de carga do jogador; o servidor valida as ações. */
  exhaustionLevel?: number;
  encumbrance?: "light" | "heavy" | "overloaded";
  feats?: Feat[];
  factionFeat?: CustomFeat | null;
  specialFeat?: CustomFeat | null;
  specialization?: Specialization | null;
  // Identificação
  id: string; // ID único na sessão de combate
  templateId?: string; // ID original (do Character ou NpcTemplate)
  name: string;
  baseName?: string;
  type: "player" | "npc" | "gm" | "pet";
  ownerId?: string; // ID do player dono (para pets)
  image?: string; // Útil para o avatar no combate
  compendiumSlug?: string;

  // Suporte a Bosses de Múltiplas Fases
  phases?: NpcPhase[];
  currentPhaseIndex?: number;

  // Stats Vitais (Obrigatórios para o combate)
  hp: { current: number; max: number };
  focus: { current: number; max: number };
  armorClass: number;
  initiative: number;
  baseArmorClass?: number | null;
  speed?: string; // Adicionado (NPC tem, Player precisa ter)

  // Ações e Recursos
  turnActions: {
    standard: boolean;
    bonus: boolean;
    reaction: boolean;
  };
  deathSaves: {
    successes: number;
    failures: number;
  };
  legendaryActionsMax?: number;
  legendaryActionsRemaining?: number;

  // Dados de Combate
  attributes: Record<AttributeName, Attribute>;
  stances: Stance[];
  activeStanceId?: string | null; // Padronizado para ID

  skills: Skill[];
  spells: Spell[]; // Padronizado (Player.grimoire vira Combatant.spells)

  // Equipamento/Ações: Aqui aceitamos string (NPC) ou Detalhado (Player)
  // Ou simplificamos tudo para string para o combate ficar leve
  weapons: {
    melee?: CombatWeaponData; // Arma Primária
    ranged?: CombatWeaponData; // Arma Secundária/Distância
  };

  equipmentSummary?: string;
  actionsDescription?: string;

  // Condições ativas (ex: Cego, Prostrado, Confuso)
  conditions: ActiveCondition[];
}

export type CombatantUpdate = Partial<
  Omit<Combatant, "hp" | "focus" | "turnActions" | "deathSaves" | "conditions">
> & {
  hp?: Partial<Combatant["hp"]>;
  focus?: Partial<Combatant["focus"]>;
  turnActions?: Partial<Combatant["turnActions"]>;
  deathSaves?: Partial<Combatant["deathSaves"]>;
  conditions?: ActiveCondition[];
};

export interface NpcTemplate {
  feats?: Feat[];
  factionFeat?: CustomFeat | null;
  specialFeat?: CustomFeat | null;
  specialization?: Specialization | null;
  id: string;
  name: string;
  image?: string;

  level: number;
  class: CharacterClass | string;
  ancestry: string;

  maxHp: number;
  hpFormula?: string;
  armorClass: number;
  acDetail?: string;
  maxFocus: number;

  attributes: Record<AttributeName, Attribute>;

  stances: Stance[];
  skills: Skill[];
  spells: Spell[];

  initiativeBonus: number;
  speed: string;
  weapons?: {
    melee?: CombatWeaponData;
    ranged?: CombatWeaponData;
  };
  equipment?: string;
  actions?: string;
  phases?: NpcPhase[];
  legendaryActionsMax?: number;
  entryKind?: "npc" | "creature";
  region?: string;
  subtype?: string;
  dangerLabel?: string;
  materialLabel?: string;
  lore?: string;
  compendiumSlug?: string;
}

// Exemplo de tipos para o futuro WebSocket

export type WebSocketEvent =
  | {
      type: "JOIN_SESSION";
      payload: { sessionId: string; character: Character };
    }
  | { type: "UPDATE_HP"; payload: { combatantId: string; newHp: number } }
  | {
      type: "CHANGE_STANCE";
      payload: { combatantId: string; stanceId: string; newAC: number };
    }
  | { type: "NEXT_TURN"; payload: { currentInitiative: number } };

export type ActionCostType = "standard" | "bonus" | "reaction" | "free";

export interface ResolveActionPayload {
  attackerId: string;
  targetId?: string | null;
  targets?: Array<{ targetId: string; damageAmount: number; healingAmount: number }>;
  actionName: string;

  // Custos
  costType: ActionCostType;
  focusCost: number;

  // Efeitos (single-target)
  damageAmount: number;
  healingAmount: number;

  // Condições a aplicar nos alvos
  appliedConditions?: Array<{
    targetId: string;
    conditionName: ConditionName;
    durationTurns?: number; // undefined = permanente
    description: string;
  }>;
}

export interface GameEvent {
  id: number;
  type: string;
  target_id: string | null;
  attacker_name: string;
  skill_name: string;
  value: number;
}

export interface SavingThrowRequest {
  attackId: string;
  attackerId: string;
  attackerName?: string;
  actionName?: string;
  saveAttribute: AttributeName;
  saveDC: number;
  baseDamage: number;
  halfOnSave: boolean;
  targetIds: string[];
}

export interface SavingThrowSubmission {
  attackId: string;
  targetId: string;
  targetName?: string;
  roll: number;
  total: number;
  passed: boolean;
  damageAmount: number;
}

