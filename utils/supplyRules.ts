import type {
  AmmoType,
  Character,
  EquipmentItem,
  Item,
  Skill,
  Stance,
  StanceManeuverConfig,
  SupplyKind,
} from "../types/rpg";
import type { RpgIconName } from "../components/ui/RpgIcon";

export type SupplyAmounts = Partial<Record<SupplyKind, number>>;

export const SUPPLY_KINDS: SupplyKind[] = [
  "ration",
  "water",
  "arrow",
  "bolt",
  "powder",
  "bullet",
];

/**
 * Nome, ícone (RpgIcon: próprio ou MaterialCommunityIcons) e peso padrão em kg, usados ao criar o
 * item, e como escrever a quantidade na interface. O peso pode ser editado.
 * Pesos do Livro de Regras (Munição e Consumíveis): Ração 0,5 kg; Cantil 2 kg
 * com 4 cargas; 20 flechas ou virotes 1 kg; 20 balas e pólvora 1 kg.
 */
export const SUPPLY_INFO: Record<
  SupplyKind,
  { name: string; singular: string; plural: string; icon: RpgIconName; weight: number }
> = {
  ration: { name: "Ração", singular: "ração", plural: "rações", icon: "food-drumstick", weight: 0.5 },
  water: { name: "Água", singular: "carga de água", plural: "cargas de água", icon: "cup-water", weight: 0.5 },
  arrow: { name: "Flecha", singular: "flecha", plural: "flechas", icon: "arrow-projectile", weight: 0.05 },
  bolt: { name: "Virote", singular: "virote", plural: "virotes", icon: "arrow-projectile-multiple", weight: 0.05 },
  powder: { name: "Pólvora", singular: "carga de pólvora", plural: "cargas de pólvora", icon: "powder-horn", weight: 0.02 },
  bullet: { name: "Bala", singular: "bala", plural: "balas", icon: "lead-shot", weight: 0.03 },
};

export const AMMO_TYPES: AmmoType[] = ["arrow", "bolt", "firearm"];

export const AMMO_LABEL: Record<AmmoType, string> = {
  arrow: "Flecha",
  bolt: "Virote",
  firearm: "Pólvora e bala",
};

/** Ícone da arma (RpgIcon) e do botão de disparo, de acordo com a munição. */
export const AMMO_ICON: Record<AmmoType, RpgIconName> = {
  arrow: "bow-arrow",
  bolt: "crossbow",
  firearm: "flintlock",
};

export const SHOT_ICON: Record<AmmoType, RpgIconName> = {
  arrow: "bullseye-arrow",
  bolt: "bullseye-arrow",
  firearm: "fire",
};

/** O que um único disparo gasta. */
export const AMMO_COST: Record<AmmoType, SupplyKind[]> = {
  arrow: ["arrow"],
  bolt: ["bolt"],
  firearm: ["powder", "bullet"],
};

// Nomes exatos (sem acento, em minúsculas): "Água Benta" não é água de beber.
const SUPPLY_ALIASES: Record<string, SupplyKind> = {
  racao: "ration",
  racoes: "ration",
  agua: "water",
  aguas: "water",
  flecha: "arrow",
  flechas: "arrow",
  virote: "bolt",
  virotes: "bolt",
  polvora: "powder",
  bala: "bullet",
  balas: "bullet",
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

export function getItemSupply(item: Pick<Item, "name" | "supply">): SupplyKind | null {
  if (item.supply === "none") return null;
  return item.supply ?? SUPPLY_ALIASES[normalize(item.name)] ?? null;
}

export function getWeaponAmmo(
  weapon: Pick<EquipmentItem, "name" | "ammoType">,
): AmmoType | null {
  if (weapon.ammoType === "none") return null;
  if (weapon.ammoType) return weapon.ammoType;

  const name = normalize(weapon.name);
  if (/\barcos?\b/.test(name)) return "arrow";
  if (/\bbestas?\b/.test(name)) return "bolt";
  if (/\b(pistolas?|mosquetes?|bacamartes?|rifles?|espingardas?|arcabuz(es)?|revolver(es)?|garruchas?)\b/.test(name)) {
    return "firearm";
  }
  return null;
}

/** Peso padrão do item quando ele é um mantimento ou munição reconhecido. */
export function defaultSupplyWeight(item: Pick<Item, "name" | "supply">): number | null {
  const kind = getItemSupply(item);
  return kind ? SUPPLY_INFO[kind].weight : null;
}

/** "0.15000000000000002" vira "0,15". */
export function formatWeight(kg: number): string {
  return `${Number(kg.toFixed(2)).toLocaleString("pt-BR")}kg`;
}

export function countSupply(backpack: Item[], kind: SupplyKind): number {
  return backpack.reduce(
    (total, item) =>
      getItemSupply(item) === kind ? total + item.quantity : total,
    0,
  );
}

export function countShots(backpack: Item[], ammo: AmmoType): number {
  return Math.min(...AMMO_COST[ammo].map((kind) => countSupply(backpack, kind)));
}

/** Retira o que houver, até a quantidade pedida, e informa o que faltou. */
function takeSupplies(backpack: Item[], needs: SupplyAmounts) {
  const consumed: SupplyAmounts = {};
  const missing: SupplyAmounts = {};
  let items = backpack;

  for (const kind of SUPPLY_KINDS) {
    let remaining = needs[kind] ?? 0;
    if (remaining <= 0) continue;

    items = items.flatMap((item) => {
      if (remaining <= 0 || getItemSupply(item) !== kind) return [item];
      const used = Math.min(item.quantity, remaining);
      remaining -= used;
      consumed[kind] = (consumed[kind] ?? 0) + used;
      return item.quantity > used
        ? [{ ...item, quantity: item.quantity - used }]
        : [];
    });

    if (remaining > 0) missing[kind] = remaining;
  }

  return { backpack: items, consumed, missing };
}

const isEmpty = (amounts: SupplyAmounts) => Object.keys(amounts).length === 0;

export function describeSupplies(amounts: SupplyAmounts): string {
  return SUPPLY_KINDS.filter((kind) => amounts[kind])
    .map((kind) => {
      const quantity = amounts[kind]!;
      const { singular, plural } = SUPPLY_INFO[kind];
      return `${quantity} ${quantity === 1 ? singular : plural}`;
    })
    .join(", ");
}

/** Tudo ou nada: sem munição suficiente o ataque é recusado e nada é gasto. */
export function spendAmmo(backpack: Item[], ammo: AmmoType, shots = 1) {
  const needs: SupplyAmounts = {};
  for (const kind of AMMO_COST[ammo]) needs[kind] = shots;

  const result = takeSupplies(backpack, needs);
  if (!isEmpty(result.missing)) {
    return { ok: false, backpack, consumed: {}, missing: result.missing };
  }
  return { ok: true, ...result };
}

/** Habilidades e manobras que o livro declara gratuitas ("sem gastar munição"). */
export function isAmmoFree(text: string): boolean {
  return /sem gastar municao/.test(normalize(text));
}

export function maneuverUsesAmmo(
  stance: Pick<Stance, "maneuver">,
  config: Pick<StanceManeuverConfig, "opensAttackModal" | "weaponType" | "spendsAmmo">,
): boolean {
  if (config.spendsAmmo !== undefined) return config.spendsAmmo;
  // Reserva para fichas salvas antes do campo explícito: deduz pelo texto.
  if (!config.opensAttackModal || config.weaponType !== "ranged") return false;
  // "Cercar a Presa" cita disparos apenas para proibi-los ao alvo.
  if (/nao podem? disparar/.test(normalize(stance.maneuver))) return false;
  return !isAmmoFree(stance.maneuver);
}

const exhaustionChange = ({ before, after }: { before: number; after: number }) =>
  before === after ? "" : ` Exaustão: nível ${before} → ${after}.`;

export function describeLongRest({ rested, consumed, missing, exhaustion, pet }: LongRestSummary): string {
  const lines = [
    rested
      ? `PV e Foco recuperados.${exhaustionChange(exhaustion)}`
      : `Faltou ${describeSupplies(missing)}. Sem comer e beber, o descanso não traz benefícios.`,
  ];
  if (!isEmpty(consumed)) lines.push(`Você consumiu: ${describeSupplies(consumed)}.`);
  if (pet) {
    if (!isEmpty(pet.consumed)) {
      lines.push(`${pet.name} consumiu: ${describeSupplies(pet.consumed)}.${exhaustionChange(pet.exhaustion)}`);
    }
    if (!isEmpty(pet.missing)) {
      lines.push(`Faltou ${describeSupplies(pet.missing)} para ${pet.name}, que não se recuperou.`);
    }
  }
  return lines.join("\n");
}

/** Habilidade que dispara: campo explícito, ou dedução pelo texto em dados antigos. */
export function skillUsesAmmo(
  skill: Pick<Skill, "spendsAmmo" | "weaponType" | "description">,
): boolean {
  if (skill.spendsAmmo !== undefined) return skill.spendsAmmo;
  return skill.weaponType === "ranged" && !isAmmoFree(skill.description);
}

export function sanitizeRestAmount(value: unknown): number {
  const amount = Math.floor(Number(value));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export interface RestShare {
  consumed: SupplyAmounts;
  missing: SupplyAmounts;
}

export interface LongRestSummary extends RestShare {
  /** Comeu e bebeu: recuperou PV e Foco e reduziu a Exaustão em 1 nível. */
  rested: boolean;
  exhaustion: { before: number; after: number };
  /** `null` quando não há pet ou o jogador não definiu consumo para ele. */
  pet: (RestShare & { name: string; exhaustion: { before: number; after: number } }) | null;
}

export const exhaustionLevelOf = (who: { exhaustionLevel?: number } | null | undefined) =>
  sanitizeRestAmount(who?.exhaustionLevel);

/**
 * Descanso Longo (Livro de Regras): exige 1 ração e 1 carga de água. Com elas,
 * recupera todos os PV e o Foco e reduz a Exaustão em 1 nível. Sem elas, não há
 * benefício (o que havia é consumido mesmo assim). Depois, o pet consome o que o
 * jogador definiu e, se comeu e bebeu, também reduz 1 nível de Exaustão.
 * O livro não diz como se ganha Exaustão; os níveis são ajustados à mão.
 */
export function applyLongRest(
  character: Character,
  now: Date = new Date(),
): { character: Character; summary: LongRestSummary } {
  const own = takeSupplies(character.backpack, { ration: 1, water: 1 });
  const rested = isEmpty(own.missing);
  const before = exhaustionLevelOf(character);
  const after = rested ? Math.max(0, before - 1) : before;

  let backpack = own.backpack;
  let pet = character.pet;
  let petSummary: LongRestSummary["pet"] = null;

  if (pet) {
    const needs: SupplyAmounts = {
      ration: sanitizeRestAmount(pet.rationsPerRest),
      water: sanitizeRestAmount(pet.waterPerRest),
    };
    if (needs.ration || needs.water) {
      const share = takeSupplies(backpack, needs);
      backpack = share.backpack;
      const petBefore = exhaustionLevelOf(pet);
      const petAfter = isEmpty(share.missing) ? Math.max(0, petBefore - 1) : petBefore;
      petSummary = {
        name: pet.name,
        consumed: share.consumed,
        missing: share.missing,
        exhaustion: { before: petBefore, after: petAfter },
      };
      pet = { ...pet, exhaustionLevel: petAfter };
    }
  }

  const { hp, focus } = character.stats;

  return {
    character: {
      ...character,
      backpack,
      pet,
      exhaustionLevel: after,
      lastLongRestAt: rested ? now.toISOString() : character.lastLongRestAt,
      stats: rested
        ? {
            hp: { ...hp, current: hp.max },
            focus: { ...focus, current: focus.max },
          }
        : character.stats,
    },
    summary: {
      rested,
      consumed: own.consumed,
      missing: own.missing,
      exhaustion: { before, after },
      pet: petSummary,
    },
  };
}

/** Ficha mais recente, atualizada na hora, antes de o React re-renderizar. */
export interface LatestCharacter {
  current: Character;
}

export type RangedShotResult =
  | { ok: true; patch?: Pick<Character, "backpack"> }
  | { ok: false; missing: string };

/**
 * Gasta munição da arma à distância. Valida e gasta sobre a mesma ficha
 * (`latest.current`) e a atualiza na hora, então duas chamadas no mesmo tick
 * enxergam o gasto uma da outra. `patch` traz só os campos alterados.
 */
export function spendRangedShots(
  latest: LatestCharacter,
  shots = 1,
): RangedShotResult {
  const ammo = getWeaponAmmo(latest.current.equipment.rangedWeapon);
  if (!ammo) return { ok: true };

  const result = spendAmmo(latest.current.backpack, ammo, shots);
  if (!result.ok) return { ok: false, missing: describeSupplies(result.missing) };

  const patch = { backpack: result.backpack };
  latest.current = { ...latest.current, ...patch };
  return { ok: true, patch };
}

/** Descanso longo sobre a ficha mais recente; mesmo contrato de `spendRangedShots`. */
export function takeLongRest(
  latest: LatestCharacter,
  now: Date = new Date(),
): {
  summary: LongRestSummary;
  patch: Pick<Character, "backpack" | "pet" | "exhaustionLevel" | "lastLongRestAt" | "stats">;
} {
  const { character, summary } = applyLongRest(latest.current, now);
  const patch = {
    backpack: character.backpack,
    pet: character.pet,
    exhaustionLevel: character.exhaustionLevel,
    lastLongRestAt: character.lastLongRestAt,
    stats: character.stats,
  };
  latest.current = { ...latest.current, ...patch };
  return { summary, patch };
}
