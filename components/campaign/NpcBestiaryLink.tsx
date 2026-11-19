import { ThemeColors } from "@/constants/theme";
import { useCampaignMeta } from "@/context/CampaignContext";
import { CampaignApiError, createCampaignApi } from "@/services/campaignApi";
import { formatBestiaryField } from "@/utils/bestiarySheetFormat";
import React, { useMemo, useState } from "react";
import { Image, Platform, Text, TouchableOpacity, View } from "react-native";

const fieldLabels: Record<string, string> = {
  id: "Identificador", name: "Nome", level: "Nível", class: "Classe", ancestry: "Ancestralidade",
  maxHp: "Pontos de vida", hpFormula: "Fórmula de vida", armorClass: "CA base", acDetail: "Detalhes da CA",
  maxFocus: "Foco", attributes: "Atributos", stances: "Posturas", skills: "Habilidades", spells: "Magias",
  initiativeBonus: "Iniciativa", speed: "Deslocamento", weapons: "Armas", equipment: "Equipamento",
  actions: "Ações", phases: "Fases", feats: "Façanhas", factionFeat: "Façanha faccional",
  specialFeat: "Façanha especial", specialization: "Especialização",
  createdAt: "Criado em", updatedAt: "Atualizado em",
};

interface Props {
  campaignId: string; npcId: string; baseUrl: string; sessionToken: string;
  colors: ThemeColors; onSessionExpired: () => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

/** O vínculo é consultado no celular durante a mesa: alvo de toque de 44px. */
const touchTarget = { paddingVertical: 11, minHeight: 44, justifyContent: "center" } as const;

/** Consulta e vincula uma ficha privada sem alterar o NPC ou o bestiário. */
export function NpcBestiaryLink({ campaignId, npcId, baseUrl, sessionToken, colors, onSessionExpired }: Props) {
  const { npcLibrary, isLoaded } = useCampaignMeta();
  const client = useMemo(() => createCampaignApi({ baseUrl, getAccessToken: () => sessionToken }), [baseUrl, sessionToken]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [linkedId, setLinkedId] = useState<string | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const linked = npcLibrary.find((npc) => npc.id === linkedId);

  async function perform(work: () => Promise<void>) {
    setBusy(true); setError("");
    try { await work(); } catch (cause) {
      if (cause instanceof CampaignApiError && cause.status === 401) onSessionExpired();
      else setError("Não foi possível carregar ou salvar o vínculo. Tente novamente.");
    } finally { setBusy(false); }
  }

  function toggle() {
    if (open) { setOpen(false); setEditing(false); setShowSheet(false); return; }
    setOpen(true);
    void perform(async () => { const result = await client.getNpcBestiaryLink(campaignId, npcId); setLinkedId(result.templateId); setSelection(result.templateId); });
  }

  function save() {
    void perform(async () => { const result = await client.setNpcBestiaryLink(campaignId, npcId, selection); setLinkedId(result.templateId); setEditing(false); setShowSheet(false); });
  }

  const button = (label: string, action: () => void, disabled = false) => (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={action} style={[touchTarget, webPointer]}>
      <Text style={{ color: disabled ? colors.textSecondary : colors.gmAccent }}>{label}</Text>
    </TouchableOpacity>
  );

  return <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingVertical: 8 }}>
    {button(open ? "Fechar vínculo do bestiário" : "Ficha do bestiário", toggle, busy)}
    {open && <View style={{ gap: 6 }}>
      <Text style={{ color: colors.textSecondary }}>Visível apenas ao mestre. O vínculo não inicia combate nem modifica a ficha.</Text>
      <Text style={{ color: colors.textSecondary }}>A ficha precisa estar disponível no bestiário deste dispositivo; sincronize o bestiário para usá-la em outro dispositivo.</Text>
      {!!error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
      {busy && <Text style={{ color: colors.textSecondary }}>Carregando...</Text>}
      {!busy && !error && !editing && <>
        <Text style={{ color: colors.text }}>{linked ? `Vinculada: ${linked.name}` : linkedId ? (isLoaded ? "Ficha vinculada indisponível neste bestiário." : "Carregando bestiário...") : "Nenhuma ficha vinculada."}</Text>
        {!!linked && button(showSheet ? "Ocultar ficha" : "Consultar ficha", () => setShowSheet(!showSheet))}
        {showSheet && linked && <View style={{ gap: 5 }}>
          {!!linked.image && <Image source={{ uri: linked.image }} accessibilityLabel={`Imagem de ${linked.name}`} style={{ width: 100, height: 100 }} />}
          {Object.entries(linked)
            .filter(([key, value]) => key !== "image" && key !== "id" && formatBestiaryField(key, value))
            .map(([key, value]) => <View key={key}>
              <Text style={{ color: colors.textSecondary, fontWeight: "700" }}>{fieldLabels[key] || key}</Text>
              <Text selectable style={{ color: colors.text }}>{formatBestiaryField(key, value)}</Text>
            </View>)}
        </View>}
        {button("Alterar vínculo", () => { setSelection(linkedId); setEditing(true); })}
      </>}
      {editing && !busy && <>
        {!npcLibrary.length && <Text style={{ color: colors.textSecondary }}>Nenhuma ficha disponível no bestiário deste dispositivo.</Text>}
        {button(selection === null ? "✓ Sem vínculo" : "Sem vínculo", () => setSelection(null))}
        {npcLibrary.map((npc) => <React.Fragment key={npc.id}>{button(`${selection === npc.id ? "✓ " : ""}${npc.name}`, () => setSelection(npc.id))}</React.Fragment>)}
        {button("Salvar vínculo", save)}
        {button("Cancelar", () => { setSelection(linkedId); setEditing(false); })}
      </>}
    </View>}
  </View>;
}
