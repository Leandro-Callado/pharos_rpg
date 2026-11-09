type BestiaryRecord = Record<string, unknown>;

const timestampKeys = new Set(["createdAt", "updatedAt"]);

/** A ficha vem da sincronização do bestiário, então nenhuma forma é garantida. */
function isRecord(value: unknown): value is BestiaryRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

/** ISO da store vira "09/11/2026 21:39"; valor imprevisível permanece como veio. */
function formatTimestamp(value: unknown): string {
  if (typeof value !== "string") return asText(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const hour = String(date.getUTCHours()).padStart(2, "0");
  const minute = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day}/${month}/${date.getUTCFullYear()} ${hour}:${minute}`;
}

function signedModifier(value: unknown): string {
  const text = asText(value);
  if (!text) return "";
  return typeof value === "number" && value >= 0 ? `(+${text})` : `(${text})`;
}

function attributeLine(name: string, entry: unknown): string {
  if (!isRecord(entry)) return `${name} ${asText(entry)}`.trim();
  const label = asText(entry.name) || name;
  return [label, asText(entry.value), signedModifier(entry.modifier)].filter(Boolean).join(" ");
}

function detailLine(key: string, entry: unknown): string {
  if (!isRecord(entry)) return asText(entry);
  const name = asText(entry.name) || asText(entry.id);
  if (key === "phases") {
    const hp = asText(entry.maxHp);
    const armorClass = asText(entry.armorClass);
    return [name, hp ? `${hp} PV` : "", armorClass ? `CA ${armorClass}` : ""].filter(Boolean).join(", ");
  }
  const detail = [
    asText(entry.benefit),
    asText(entry.description),
    asText(entry.effect),
    asText(entry.damage),
  ].filter(Boolean).join(" — ");
  if (name && detail) return `${name} — ${detail}`;
  if (name || detail) return name || detail;
  return JSON.stringify(entry);
}

/**
 * Texto legível de um campo da ficha do bestiário, sem despejar JSON na tela.
 * formatBestiaryField("attributes", { Força: { value: 18, modifier: 4 } }) → "Força 18 (+4)"
 */
export function formatBestiaryField(key: string, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (timestampKeys.has(key)) return formatTimestamp(value);
  if (Array.isArray(value)) return value.map((entry) => detailLine(key, entry)).filter(Boolean).join("\n");
  if (isRecord(value)) {
    if (key === "attributes") {
      return Object.entries(value).map(([name, entry]) => attributeLine(name, entry)).filter(Boolean).join("\n");
    }
    return detailLine(key, value);
  }
  return asText(value);
}
