import type { CompendiumDisplayItem } from "@/components/gm/CompendiumDetailPanel";
import type { CompendiumEntryDraft } from "@/components/modals/CompendiumEntryModal";
import { useCampaignAuth } from "@/context/CampaignAuthContext";
import {
  COMPENDIUM_CATALOG,
  findCompendiumEntryBySlug,
} from "@/data/compendiumData";
import { catalogEntryToNpcTemplate } from "@/data/compendiumTypes";
import {
  type CampaignCompendiumEntry,
  type CampaignMember,
  type CompendiumVisibility,
  createCampaignApi,
} from "@/services/campaignApi";
import type { NpcTemplate } from "@/types/rpg";
import {
  isCreatureTemplate,
  resolveFaunaCombatTemplate,
} from "@/utils/npcCompendiumMigration";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";

const LOCAL_COMPENDIUM_KEY = "@pharos_gm_compendium_local_v1";

export function useGmCompendium(npcLibrary: NpcTemplate[]) {
  const [session] = useCampaignAuth();
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [members, setMembers] = useState<CampaignMember[]>([]);
  const [serverEntries, setServerEntries] = useState<CampaignCompendiumEntry[]>([]);
  const [localEntries, setLocalEntries] = useState<CampaignCompendiumEntry[]>([]);
  const [savingVisibility, setSavingVisibility] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LOCAL_COMPENDIUM_KEY)
      .then((raw) => {
        if (raw) setLocalEntries(JSON.parse(raw) as CampaignCompendiumEntry[]);
      })
      .catch(() => {});
  }, []);

  const refreshServer = useCallback(async () => {
    if (session?.role !== "gm") {
      setCampaignId(null);
      setMembers([]);
      setServerEntries([]);
      return;
    }
    try {
      const api = createCampaignApi({
        baseUrl: session.baseUrl,
        getAccessToken: () => session.token,
      });
      const campaigns = await api.listCampaigns();
      const gmCamp = campaigns.find((c) => c.role === "gm") ?? campaigns[0];
      if (!gmCamp) return;
      setCampaignId(gmCamp.id);
      const [detail, entries] = await Promise.all([
        api.getCampaign(gmCamp.id),
        api.listCompendium(gmCamp.id),
      ]);
      setMembers(detail.members);
      setServerEntries(entries);
    } catch {
      // Offline/local fallback continues working seamlessly
    }
  }, [session]);

  useEffect(() => {
    refreshServer();
  }, [refreshServer]);

  const activeOverrides = session?.role === "gm" && campaignId ? serverEntries : localEntries;

  const items = useMemo<CompendiumDisplayItem[]>(() => {
    const bySlug = new Map<string, CampaignCompendiumEntry>();
    for (const entry of activeOverrides) {
      if (entry.slug) bySlug.set(entry.slug, entry);
    }

    const catalogItems: CompendiumDisplayItem[] = COMPENDIUM_CATALOG.map((cat) => {
      const ov = bySlug.get(cat.slug);
      const combatTemplate =
        cat.kind === "fauna"
          ? resolveFaunaCombatTemplate(ov?.combatTemplateId || cat.slug, npcLibrary)
          : undefined;
      return {
        id: ov?.id ?? `catalog-${cat.slug}`,
        slug: cat.slug,
        kind: cat.kind,
        name: ov?.name ?? cat.name,
        subtitle: ov?.subtitle ?? cat.subtitle,
        region: ov?.region ?? cat.region,
        subtype: ov?.subtype ?? cat.subtype,
        dangerLabel: ov?.dangerLabel ?? cat.dangerLabel,
        materialLabel: ov?.materialLabel ?? cat.materialLabel,
        lore: ov?.lore ?? cat.lore,
        imageAsset: cat.imageAsset,
        imageUri: ov?.image ?? null,
        visibility: ov?.visibility ?? "gm",
        visibleToMemberIds: (ov as unknown as { visibleToMemberIds?: string[] })?.visibleToMemberIds ?? [],
        combatTemplate,
      };
    });

    // Migrated creatures from npcLibrary without a catalog slug
    const migratedItems: CompendiumDisplayItem[] = npcLibrary
      .filter((npc) => isCreatureTemplate(npc) && !npc.compendiumSlug)
      .map((npc) => {
        const slug = `npc-${npc.id}`;
        const ov = bySlug.get(slug);
        return {
          id: ov?.id ?? slug,
          slug,
          kind: "fauna",
          name: ov?.name ?? npc.name,
          subtitle: ov?.subtitle ?? npc.ancestry,
          region: ov?.region ?? npc.region ?? "Masurig",
          subtype: ov?.subtype ?? npc.subtype ?? npc.ancestry,
          dangerLabel: ov?.dangerLabel ?? npc.dangerLabel ?? "Moderado",
          materialLabel: ov?.materialLabel ?? npc.materialLabel ?? "",
          lore: ov?.lore ?? npc.lore ?? npc.actions ?? "",
          imageUri: ov?.image ?? npc.image ?? null,
          visibility: ov?.visibility ?? "gm",
          visibleToMemberIds: (ov as unknown as { visibleToMemberIds?: string[] })?.visibleToMemberIds ?? [],
          combatTemplate: npc,
          isCustom: true,
        };
      });

    // Custom entries created via "Nova entrada"
    const catalogSlugs = new Set(COMPENDIUM_CATALOG.map((c) => c.slug));
    const migratedSlugs = new Set(migratedItems.map((m) => m.slug));
    const customItems: CompendiumDisplayItem[] = activeOverrides
      .filter((e) => !catalogSlugs.has(e.slug ?? "") && !migratedSlugs.has(e.slug ?? ""))
      .map((e) => ({
        id: e.id,
        slug: e.slug ?? e.id,
        kind: e.kind,
        name: e.name,
        subtitle: e.subtitle ?? "",
        region: e.region ?? "Masurig",
        subtype: e.subtype ?? "",
        dangerLabel: e.dangerLabel ?? "",
        materialLabel: e.materialLabel ?? "",
        lore: e.lore ?? "",
        imageAsset: findCompendiumEntryBySlug(e.slug)?.imageAsset,
        imageUri: e.image ?? null,
        visibility: e.visibility,
        visibleToMemberIds: (e as unknown as { visibleToMemberIds?: string[] }).visibleToMemberIds ?? [],
        combatTemplate:
          e.kind === "fauna"
            ? resolveFaunaCombatTemplate(e.combatTemplateId || e.slug || e.id, npcLibrary) ??
              catalogEntryToNpcTemplate({
                slug: e.slug || e.id,
                kind: "fauna",
                name: e.name,
                subtitle: e.subtitle ?? "",
                region: e.region ?? "Masurig",
                subtype: e.subtype ?? "Criatura",
                dangerLabel: e.dangerLabel ?? "Moderado",
                materialLabel: e.materialLabel ?? "",
                lore: e.lore ?? "",
              })
            : undefined,
        isCustom: true,
      }));

    return [...customItems, ...migratedItems, ...catalogItems];
  }, [activeOverrides, npcLibrary]);

  const persistLocal = useCallback((next: CampaignCompendiumEntry[]) => {
    setLocalEntries(next);
    AsyncStorage.setItem(LOCAL_COMPENDIUM_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const saveVisibility = useCallback(
    async (
      item: CompendiumDisplayItem,
      visibility: CompendiumVisibility,
      visibleToMemberIds: string[],
    ) => {
      setSavingVisibility(true);
      try {
        const payload = {
          slug: item.slug,
          kind: item.kind,
          name: item.name,
          subtitle: item.subtitle,
          region: item.region,
          subtype: item.subtype,
          dangerLabel: item.dangerLabel,
          materialLabel: item.materialLabel,
          lore: item.lore,
          image: item.imageUri ?? null,
          visibility,
          visibleToMemberIds,
          combatTemplateId: item.combatTemplate?.id ?? null,
        };
        if (session?.role === "gm" && campaignId) {
          const api = createCampaignApi({
            baseUrl: session.baseUrl,
            getAccessToken: () => session.token,
          });
          const saved = await api.saveCompendiumEntry(campaignId, payload);
          setServerEntries((prev) => {
            const filtered = prev.filter((e) => e.id !== saved.id && e.slug !== saved.slug);
            return [saved, ...filtered];
          });
        } else {
          const localItem: CampaignCompendiumEntry = {
            ...payload,
            id: item.id,
            campaignId: "local",
            visibility,
            playerNote: "",
            updatedAt: new Date().toISOString(),
          };
          persistLocal([
            localItem,
            ...localEntries.filter((e) => e.id !== localItem.id && e.slug !== localItem.slug),
          ]);
        }
      } finally {
        setSavingVisibility(false);
      }
    },
    [session, campaignId, localEntries, persistLocal],
  );

  const saveCustomEntry = useCallback(
    async (draft: CompendiumEntryDraft) => {
      const slug =
        draft.slug ||
        `${draft.kind}-${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
      const payload = {
        slug,
        kind: draft.kind,
        name: draft.name,
        subtitle: draft.subtitle,
        region: draft.region,
        subtype: draft.subtype,
        dangerLabel: draft.dangerLabel,
        materialLabel: draft.materialLabel,
        lore: draft.lore,
        image: draft.image ?? null,
        visibility: "gm" as CompendiumVisibility,
        visibleToMemberIds: [],
      };
      if (session?.role === "gm" && campaignId) {
        const api = createCampaignApi({
          baseUrl: session.baseUrl,
          getAccessToken: () => session.token,
        });
        const saved = draft.id && !draft.id.startsWith("catalog-")
          ? await api.updateCompendiumEntry(campaignId, draft.id, payload)
          : await api.saveCompendiumEntry(campaignId, payload);
        setServerEntries((prev) => [
          saved,
          ...prev.filter((e) => e.id !== saved.id && e.slug !== saved.slug),
        ]);
      } else {
        const localItem: CampaignCompendiumEntry = {
          ...payload,
          id: draft.id ?? slug,
          campaignId: "local",
          playerNote: "",
          updatedAt: new Date().toISOString(),
        };
        persistLocal([
          localItem,
          ...localEntries.filter((e) => e.id !== localItem.id && e.slug !== localItem.slug),
        ]);
      }
    },
    [session, campaignId, localEntries, persistLocal],
  );

  return {
    items,
    members,
    hasCampaign: Boolean(campaignId),
    savingVisibility,
    saveVisibility,
    saveCustomEntry,
  };
}
