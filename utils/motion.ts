import { MOTION } from "@/constants/design-tokens";
import * as Haptics from "expo-haptics";
import { useCallback, useMemo } from "react";
import { Platform } from "react-native";
import {
  Easing,
  Keyframe,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  classifyRollOutcome,
  motionDuration,
  type RollOutcome,
} from "./motionMath";

export {
  clampDismissTranslateY,
  clampPercent,
  classifyRollOutcome,
  classifyStatDelta,
  motionDuration,
  shouldDismissSwipe,
} from "./motionMath";
export type { RollOutcome, StatDelta } from "./motionMath";

export const SPRING_PRESS = {
  duration: MOTION.press,
  easing: Easing.bezier(0.25, 0.1, 0.25, 1),
};

export const SPRING_MODAL = {
  duration: MOTION.modal,
  easing: Easing.out(Easing.exp),
};

export const SPRING_TAB = {
  damping: 20,
  stiffness: 240,
  mass: 0.7,
};

export type HapticKind =
  | "light"
  | "selection"
  | "medium"
  | "success"
  | "warning";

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
      case "success":
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        break;
      case "warning":
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
        break;
    }
  } catch {
    // Falha silenciosa em dispositivos sem motor háptico
  }
}

export function useIsReducedMotion() {
  return useReducedMotion();
}

export function reducedTransition(
  isReducedMotion: boolean,
  durationMs: number = MOTION.modal,
) {
  return isReducedMotion ? undefined : LinearTransition.duration(durationMs);
}

export function rollRowEntering(isReducedMotion: boolean) {
  if (isReducedMotion) return undefined;
  return new Keyframe({
    0: { transform: [{ translateY: -6 }, { scale: 0.97 }] },
    100: {
      transform: [{ translateY: 0 }, { scale: 1 }],
      easing: Easing.out(Easing.cubic),
    },
  }).duration(MOTION.press);
}

/**
 * Feedback animado e tátil compartilhado para resultados de rolagem de dados.
 */
export function useRollFeedback() {
  const isReducedMotion = useIsReducedMotion();
  const resultScale = useSharedValue(1);
  const resultShakeX = useSharedValue(0);

  const historyRowEntering = useMemo(
    () => rollRowEntering(isReducedMotion),
    [isReducedMotion],
  );

  const resultAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: resultShakeX.value },
      { scale: resultScale.value },
    ],
  }));

  const triggerRollFeedback = useCallback(
    (sides: number, result: number): RollOutcome => {
      const outcome = classifyRollOutcome(sides, result);
      if (outcome === "critical") {
        triggerHaptic("success");
      } else if (outcome === "fumble") {
        triggerHaptic("warning");
      }

      const duration = motionDuration(MOTION.press, isReducedMotion);
      if (duration > 0) {
        if (outcome === "critical") {
          resultShakeX.value = 0;
          resultScale.value = withSequence(
            withTiming(1.26, { duration }),
            withTiming(1, SPRING_PRESS),
          );
        } else if (outcome === "fumble") {
          resultScale.value = withSequence(
            withTiming(0.92, { duration: Math.round(duration * 0.7) }),
            withTiming(1, SPRING_PRESS),
          );
          resultShakeX.value = withSequence(
            withTiming(-7, { duration: 45 }),
            withTiming(7, { duration: 45 }),
            withTiming(-5, { duration: 45 }),
            withTiming(5, { duration: 45 }),
            withTiming(0, { duration: 45 }),
          );
        } else {
          resultShakeX.value = 0;
          resultScale.value = withSequence(
            withTiming(1.16, { duration }),
            withTiming(1, SPRING_PRESS),
          );
        }
      }

      return outcome;
    },
    [isReducedMotion, resultScale, resultShakeX],
  );

  return {
    isReducedMotion,
    resultAnimStyle,
    historyRowEntering,
    triggerRollFeedback,
  };
}
