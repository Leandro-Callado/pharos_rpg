import { ConditionName } from "@/types/rpg";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { ChipSemantic } from "@/constants/design-tokens";

// Mapeamento visual de cada condição.
//
// `color` é um token semântico da paleta ativa, não um hex. A identidade de cada
// condição é carried pelo icon e pelo label; a cor só precisa comunicar severidade
// e sobreviver a uma troca de paleta (docs/IDENTIDADE_VISUAL.md §14). Eran 13 hex
// Material heredados del tema anterior: #78909c, #ef5350, #66bb6a...
//
// error   → impide acciones (Incapacitado, Paralisado, Atordoado)
// warning → desventaja o penalidad (Amedrontado, Intimidado, Envenenado, Lento)
// info    → condición posicional o de control (Prostrado, Agarrado, Confuso)
// textSecondary → sensorial, sin impacto mecánico grave (Cego, Surdo)
export const CONDITION_CONFIG: Record<
  ConditionName,
  {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: ChipSemantic;
    label: string;
    description: string;
  }
> = {
  Cego: {
    icon: "eye-off",
    color: "textSecondary",
    label: "Cego",
    description:
      "Falha automática em testes que dependam de visão. Ataques contra você têm Vantagem, seus ataques têm Desvantagem.",
  },
  Surdo: {
    icon: "ear-hearing-off",
    color: "textSecondary",
    label: "Surdo",
    description:
      "Falha automática em testes que dependam de audição. Desvantagem em testes de Iniciativa.",
  },
  Prostrado: {
    icon: "human-handsdown",
    color: "info",
    label: "Prostrado",
    description:
      "Ataques corpo a corpo contra você têm Vantagem. Ataques à distância contra você têm Desvantagem. Seus ataques têm Desvantagem.",
  },
  Confuso: {
    icon: "head-question",
    color: "info",
    label: "Confuso",
    description:
      "Não pode realizar reações. No seu turno, role 1d10 para determinar sua ação.",
  },
  Amedrontado: {
    icon: "emoticon-dead",
    color: "warning",
    label: "Amedrontado",
    description:
      "Desvantagem em testes de habilidade e ataques enquanto a fonte do medo estiver visível. Não pode se mover na direção da fonte.",
  },
  Intimidado: {
    icon: "alert-decagram",
    color: "warning",
    label: "Intimidado",
    description:
      "Desvantagem no próximo teste de habilidade ou ataque. Removido após a primeira rolagem.",
  },
  Incapacitado: {
    icon: "cancel",
    color: "error",
    label: "Incapacitado",
    description:
      "Não pode realizar ações nem reações.",
  },
  Paralisado: {
    icon: "lightning-bolt",
    color: "error",
    label: "Paralisado",
    description:
      "Incapacitado e não pode se mover nem falar. Falha automática em testes de FOR e DES. Ataques têm Vantagem e acertos corpo a corpo são Críticos.",
  },
  Envenenado: {
    icon: "flask",
    color: "warning",
    label: "Envenenado",
    description:
      "Desvantagem em rolagens de ataque e testes de habilidade.",
  },
  Agarrado: {
    icon: "hand-back-left",
    color: "info",
    label: "Agarrado",
    description:
      "Velocidade reduzida a 0. Termina se o agarrador ficar incapacitado ou um efeito separar as criaturas.",
  },
  Lento: {
    icon: "tortoise",
    color: "warning",
    label: "Lento",
    description:
      "Velocidade reduzida pela metade. Penalidade de -2 na CA e testes de DES. Não pode usar reações.",
  },
  Atordoado: {
    icon: "star-four-points",
    color: "error",
    label: "Atordoado",
    description:
      "Incapacitado, não pode se mover. Fala de forma desconexa. Falha automática em testes de FOR e DES. Ataques contra você têm Vantagem.",
  },
};

// Emoji alternativo para logs e fallback
export const CONDITION_EMOJI: Record<ConditionName, string> = {
  Cego: "🙈",
  Surdo: "🙉",
  Prostrado: "🔻",
  Confuso: "😵‍💫",
  Amedrontado: "😨",
  Intimidado: "😠",
  Incapacitado: "🚫",
  Paralisado: "⚡",
  Envenenado: "🧪",
  Agarrado: "🤝",
  Lento: "🐢",
  Atordoado: "💫",
};
