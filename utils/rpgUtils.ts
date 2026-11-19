const getMod = (val: number) => Math.floor((val - 10) / 2);
export const formatMod = (val: number) => {
  const mod = getMod(val);
  return mod >= 0 ? `+${mod}` : `${mod}`;
};
export const getActionKey = (
  actionString: string,
): "standard" | "bonus" | "reaction" | null => {
  if (!actionString) return null;
  const lower = actionString.toLowerCase();
  if (lower.includes("bônus") || lower.includes("bonus")) return "bonus";
  if (lower.includes("reação") || lower.includes("reacao")) return "reaction";
  return "standard";
};

import type { Palette } from "@/constants/design-tokens";

export const getActionColor = (type: string, colors: Palette) => {
  const lower = (type || "").toLowerCase();
  if (lower.includes("bônus") || lower.includes("bonus")) return colors.warning;
  if (lower.includes("reação") || lower.includes("reaction") || lower.includes("reacao")) {
    return colors.secondary;
  }
  if (lower.includes("padrão") || lower.includes("standard")) return colors.primary;
  return colors.textSecondary;
};
