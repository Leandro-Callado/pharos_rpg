import { DiceBoard } from "@/components/rpg/DiceBoard";
import { useTheme } from "@/context/ThemeContext";
import React from "react";

export default function DiceScreen() {
  const { colors } = useTheme();

  return (
    <DiceBoard
      accentColor={colors.primary}
      buttonFillColor={colors.primary}
      buttonInkColor={colors.onPrimary}
      showStatusBar
    />
  );
}
