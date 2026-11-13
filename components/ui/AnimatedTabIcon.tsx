import { MOTION } from "@/constants/design-tokens";
import { motionDuration, SPRING_PRESS, useIsReducedMotion } from "@/utils/motion";
import React, { useEffect, useRef } from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

interface AnimatedTabIconProps {
  focused: boolean;
  children: React.ReactNode;
}

/**
 * Aplica micro-pulso de escala quando uma aba passa a ficar ativa,
 * preservando escala inicial 1 para consistência de SSR e Reduzir Movimento.
 */
export function AnimatedTabIcon({ focused, children }: AnimatedTabIconProps) {
  const isReducedMotion = useIsReducedMotion();
  const scale = useSharedValue(1);
  const prevFocusedRef = useRef(focused);

  useEffect(() => {
    if (focused && !prevFocusedRef.current) {
      const duration = motionDuration(MOTION.press, isReducedMotion);
      if (duration > 0) {
        scale.value = withSequence(
          withTiming(1.14, { duration }),
          withTiming(1, SPRING_PRESS),
        );
      }
    }
    prevFocusedRef.current = focused;
  }, [focused, isReducedMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animStyle}>{children}</Animated.View>;
}
