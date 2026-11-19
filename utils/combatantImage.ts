import { findCompendiumEntryBySlug } from "@/data/compendiumData";
import type { ImageSourcePropType } from "react-native";

export function resolveCombatantImage(item: {
  image?: string | null;
  compendiumSlug?: string | null;
}): ImageSourcePropType | undefined {
  if (item.image) {
    return { uri: item.image };
  }
  if (item.compendiumSlug) {
    return findCompendiumEntryBySlug(item.compendiumSlug)?.imageAsset;
  }
  return undefined;
}
