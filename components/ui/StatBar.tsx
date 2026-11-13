import { MOTION } from "@/constants/design-tokens";
import {
  clampPercent,
  classifyStatDelta,
  motionDuration,
  useIsReducedMotion,
} from "@/utils/motion";
import React, { useEffect, useRef } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

interface Props {
  current: number;
  max: number;
  color: string;
  backgroundColor: string;
  height?: number;
}

export const StatBar = ({
  current,
  max,
  color,
  backgroundColor,
  height = 8,
}: Props) => {
  const targetPercent = clampPercent(current, max);
  const progress = useSharedValue(targetPercent);
  const trackScaleY = useSharedValue(1);
  const prevCurrentRef = useRef(current);
  const isReducedMotion = useIsReducedMotion();

  useEffect(() => {
    const duration = motionDuration(MOTION.modal, isReducedMotion);
    if (duration === 0) {
      progress.value = targetPercent;
      prevCurrentRef.current = current;
      return;
    }

    progress.value = withTiming(targetPercent, {
      duration,
      easing: Easing.out(Easing.cubic),
    });

    const delta = classifyStatDelta(prevCurrentRef.current, current);
    prevCurrentRef.current = current;

    if (delta !== "none") {
      const pulseMs = motionDuration(MOTION.press, isReducedMotion);
      trackScaleY.value = withSequence(
        withTiming(delta === "loss" ? 1.28 : 1.18, { duration: pulseMs }),
        withTiming(1, { duration: pulseMs }),
      );
    }
  }, [current, targetPercent, isReducedMotion, progress, trackScaleY]);

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: trackScaleY.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  return (
    <Animated.View
      style={[
        {
          height,
          backgroundColor,
          borderRadius: height / 2,
          overflow: "hidden",
        },
        trackStyle,
      ]}
    >
      <Animated.View
        style={[{ backgroundColor: color, height: "100%" }, fillStyle]}
      />
    </Animated.View>
  );
};
