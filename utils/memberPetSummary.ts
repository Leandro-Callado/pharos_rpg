export interface PetAttributeEntry {
  key: string;
  label: string;
  value: number;
  modText: string;
}

export interface MemberPetSummary {
  name: string;
  species: string;
  level: number;
  maxHp: number;
  armorClass: number;
  maxFocus: number;
  speed: string;
  initiativeBonus: number;
  attributes: PetAttributeEntry[];
  meleeLabel: string | null;
  rangedLabel: string | null;
  skillNames: string[];
  spellNames: string[];
  stanceNames: string[];
}

const PET_ATTR_LIST: { key: string; label: string }[] = [
  { key: "Força", label: "FOR" },
  { key: "Destreza", label: "DES" },
  { key: "Constituição", label: "CON" },
  { key: "Inteligência", label: "INT" },
  { key: "Sabedoria", label: "SAB" },
  { key: "Carisma", label: "CAR" },
];

function formatWeaponLabel(weapon: any): string | null {
  if (!weapon || typeof weapon !== "object" || !weapon.name) return null;
  return weapon.damage ? `${weapon.name} (${weapon.damage})` : String(weapon.name);
}

function extractNames(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => (item && typeof item === "object" && "name" in item ? String(item.name) : ""))
    .filter((name) => name.trim().length > 0);
}

/**
 * Extrai um resumo seguro do companheiro/pet sincronizado na ficha do jogador.
 */
export function extractMemberPetSummary(sheet: any): MemberPetSummary | null {
  if (!sheet || typeof sheet !== "object" || !sheet.pet || typeof sheet.pet !== "object") {
    return null;
  }

  const pet = sheet.pet;
  const rawAttrs = pet.attributes && typeof pet.attributes === "object" ? pet.attributes : {};
  const attributes: PetAttributeEntry[] = PET_ATTR_LIST.map(({ key, label }) => {
    const entry = rawAttrs[key];
    const value = typeof entry?.value === "number" ? entry.value : 10;
    const mod = typeof entry?.modifier === "number" ? entry.modifier : 0;
    return {
      key,
      label,
      value,
      modText: mod >= 0 ? `+${mod}` : `${mod}`,
    };
  });

  return {
    name: typeof pet.name === "string" && pet.name.trim() ? pet.name.trim() : "Companheiro",
    species: typeof pet.species === "string" && pet.species.trim() ? pet.species.trim() : "Companheiro",
    level: typeof pet.level === "number" && Number.isFinite(pet.level) ? pet.level : 1,
    maxHp: typeof pet.maxHp === "number" && Number.isFinite(pet.maxHp) ? pet.maxHp : 0,
    armorClass: typeof pet.armorClass === "number" && Number.isFinite(pet.armorClass) ? pet.armorClass : 10,
    maxFocus: typeof pet.maxFocus === "number" && Number.isFinite(pet.maxFocus) ? pet.maxFocus : 0,
    speed: typeof pet.speed === "string" && pet.speed.trim() ? pet.speed.trim() : "9m",
    initiativeBonus:
      typeof pet.initiativeBonus === "number" && Number.isFinite(pet.initiativeBonus)
        ? pet.initiativeBonus
        : 0,
    attributes,
    meleeLabel: formatWeaponLabel(pet.weapons?.melee),
    rangedLabel: formatWeaponLabel(pet.weapons?.ranged),
    skillNames: extractNames(pet.skills),
    spellNames: extractNames(pet.spells),
    stanceNames: extractNames(pet.stances),
  };
}
