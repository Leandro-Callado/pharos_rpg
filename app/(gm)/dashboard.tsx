import { DiceBoard } from "@/components/rpg/DiceBoard";
import { useTheme } from "@/context/ThemeContext";
import React from "react";

export default function GMDashboard() {
  const { colors } = useTheme();

  return (
    <DiceBoard
      accentColor={colors.gmAccent}
      buttonFillColor={colors.gmFill}
      buttonInkColor={colors.onGmFill}
      resultLabel="Último Resultado"
      historyTitle="Histórico de Rolagens"
      emptyText="Nenhum dado rolado ainda."
    />
  );
}
