import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import type { DiceAnimationMode } from "@/utils/diceVisuals";

export const DICE_ANIMATION_MODE_KEY = "@pharos_dice_animation_mode";

function isValidMode(value: string | null): value is DiceAnimationMode {
  return value === "all" || value === "critical_only" || value === "off";
}

/**
 * Lê e persiste a preferência de animação de dados entre Jogador e Mestre.
 */
export function useDiceAnimationMode() {
  const [mode, setModeState] = useState<DiceAnimationMode>("all");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(DICE_ANIMATION_MODE_KEY)
      .then((saved) => {
        if (active && isValidMode(saved)) {
          setModeState(saved);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: DiceAnimationMode) => {
    setModeState(next);
    AsyncStorage.setItem(DICE_ANIMATION_MODE_KEY, next).catch(() => {});
  }, []);

  return { mode, setMode };
}
