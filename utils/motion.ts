import { MOTION } from "@/constants/design-tokens";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { Easing, useReducedMotion } from "react-native-reanimated";

export { clampPercent, motionDuration } from "./motionMath";

export const SPRING_PRESS = {
  duration: MOTION.press,
  easing: Easing.bezier(0.25, 0.1, 0.25, 1),
};

export const SPRING_MODAL = {
  duration: MOTION.modal,
  easing: Easing.out(Easing.exp),
};

export type HapticKind = "light" | "selection" | "medium";

export function triggerHaptic(kind: HapticKind) {
  if (Platform.OS === "web") return;

  try {
    switch (kind) {
      case "light":
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case "selection":
        void Haptics.selectionAsync();
        break;
      case "medium":
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
    }
  } catch {
    // Falha silenciosa em dispositivos sem motor háptico
  }
}

export function useIsReducedMotion() {
  return useReducedMotion();
}
