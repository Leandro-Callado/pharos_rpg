export type StoredPaletteId = "classico" | "mesa" | "grimorio" | "vinho";

export const THEME_PALETTE_STORAGE_KEY = "@pharos_rpg:theme_palette";
export const THEME_MODE_STORAGE_KEY = "@pharos_rpg:theme_mode";

const VALID_PALETTES: readonly StoredPaletteId[] = [
  "classico",
  "mesa",
  "grimorio",
  "vinho",
];

export function parseStoredPalette<T extends StoredPaletteId>(
  raw: string | null | undefined,
  fallback: T,
): StoredPaletteId {
  if (raw && (VALID_PALETTES as readonly string[]).includes(raw)) {
    return raw as StoredPaletteId;
  }
  return fallback;
}

export function parseStoredDarkMode(
  raw: string | null | undefined,
): boolean | null {
  if (raw === "dark") return true;
  if (raw === "light") return false;
  return null;
}

export function resolveEffectiveDarkMode(
  explicitDark: boolean | null,
  systemScheme: string | null | undefined,
  hydrated = true,
): boolean {
  if (!hydrated) return false;
  return explicitDark !== null ? explicitDark : systemScheme === "dark";
}
