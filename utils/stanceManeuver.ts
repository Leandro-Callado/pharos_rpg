import {
  ActionCostType,
  ActionType,
  Attributes,
  CombatWeaponData,
  Stance,
  StanceManeuverConfig,
} from "@/types/rpg";
import { weaponDamageFormula } from "@/utils/combatRules";

const EXPLICIT_COST_RE =
  /\(?\s*(\d+)\s+Focos?\s*-\s*(Ação Bônus|Ação Livre|Ação|Reação)\s*\)?/i;
const SPEND_FOCUS_RE = /Gaste\s+(\d+)\s+Focos?/i;
const OFFENSIVE_MANEUVER_RE =
  /ataque|contra-ataque|atire|dispar[aeo]|rajada|investida|redemoinho|demoli[çc][ãa]o|seq[uê]ncia implac[áa]vel/i;
const NON_ATTACK_PHRASE_RE =
  /sofre\s+desvantagem|ganhar\s+vantagem|na\s+\(10\s*\+\s*destreza/i;
const RANGED_MANEUVER_RE =
  /pistola|dispar[aeo]|atire|tiro|rajada|chumbo|muni[çc]/i;

function mapActionLabel(raw: string): ActionType {
  const lower = raw.toLowerCase();
  if (lower.includes("bônus")) return "Ação Bônus";
  if (lower.includes("livre")) return "Livre";
  if (lower.includes("reação")) return "Reação";
  return "Padrão";
}

/** Resolve custo de foco, tipo de ação e se a manobra da postura abre o AttackModal. */
export function resolveStanceManeuver(stance: Stance): StanceManeuverConfig {
  if (stance.maneuverConfig) return stance.maneuverConfig;

  const text = stance.maneuver || "";
  const explicitMatch = text.match(EXPLICIT_COST_RE);
  const spendMatch = !explicitMatch ? text.match(SPEND_FOCUS_RE) : null;

  if (!explicitMatch && !spendMatch) {
    return {
      activatable: false,
      focusCost: 0,
      actionType: "Livre",
      opensAttackModal: false,
      weaponType: "any",
    };
  }

  const focusCost = Number(explicitMatch?.[1] ?? spendMatch?.[1] ?? 0);
  const actionType = explicitMatch
    ? mapActionLabel(explicitMatch[2])
    : "Livre";

  const opensAttackModal =
    OFFENSIVE_MANEUVER_RE.test(text) && !NON_ATTACK_PHRASE_RE.test(text);
  const weaponType: "melee" | "ranged" | "any" = !opensAttackModal
    ? "any"
    : RANGED_MANEUVER_RE.test(text)
      ? "ranged"
      : "melee";

  return {
    activatable: focusCost > 0,
    focusCost,
    actionType,
    opensAttackModal,
    weaponType,
  };
}

/** Converte o ActionType da manobra para a chave de turnActions (ou null para Ação Livre). */
export function maneuverActionKey(
  actionType: ActionType,
): "standard" | "bonus" | "reaction" | null {
  if (actionType === "Ação Bônus") return "bonus";
  if (actionType === "Reação") return "reaction";
  if (actionType === "Livre") return null;
  return "standard";
}

/** Converte ActionType da manobra para ActionCostType do payload RESOLVE_ACTION. */
export function maneuverCostType(actionType: ActionType): ActionCostType {
  return maneuverActionKey(actionType) ?? "free";
}

/** Verifica se a manobra pode ser ativada considerando foco, ações disponíveis e incapacitação. */
export function canUseStanceManeuver(
  config: StanceManeuverConfig,
  focusCurrent: number,
  turnActions: { standard?: boolean; bonus?: boolean; reaction?: boolean },
  incapacitated = false,
): { ok: boolean; reason?: string } {
  if (!config.activatable) {
    return { ok: false, reason: "Manobra passiva." };
  }
  if (incapacitated) {
    return { ok: false, reason: "Personagem incapacitado." };
  }
  if (focusCurrent < config.focusCost) {
    return { ok: false, reason: "Foco insuficiente" };
  }
  const key = maneuverActionKey(config.actionType);
  if (key && turnActions[key] === false) {
    return { ok: false, reason: `${config.actionType} já gasta` };
  }
  return { ok: true };
}

/** Calcula bônus de acerto e fórmula de dano base da arma equipada para manobras ofensivas. */
export function buildStanceAttackPreset(
  actor: {
    attributes?: Partial<Attributes>;
    weapons?: {
      melee?: Partial<CombatWeaponData>;
      ranged?: Partial<CombatWeaponData>;
    };
  },
  config: StanceManeuverConfig,
): { bonus: string; damage: string } {
  const weapon =
    config.weaponType === "ranged"
      ? actor.weapons?.ranged ?? actor.weapons?.melee
      : actor.weapons?.melee ?? actor.weapons?.ranged;

  const attrName =
    weapon?.attribute ?? (config.weaponType === "ranged" ? "Destreza" : "Força");
  const attrMod = actor.attributes?.[attrName]?.modifier ?? 0;
  const attackBonus = attrMod + (weapon?.attackBonus ?? 0);
  const bonus = attackBonus >= 0 ? `+${attackBonus}` : `${attackBonus}`;
  const damage = weapon?.damage
    ? weaponDamageFormula(
        {
          name: weapon.name ?? "Arma",
          damage: weapon.damage,
          attribute: attrName,
          attackBonus: weapon.attackBonus ?? 0,
          range: weapon.range ?? "1,5m",
          damageBonus: weapon.damageBonus,
          damageIncludesAttribute: weapon.damageIncludesAttribute,
        },
        attrMod,
      )
    : "0";
  return { bonus, damage };
}
