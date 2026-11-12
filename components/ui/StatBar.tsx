import { MOTION } from "@/constants/design-tokens";
import { clampPercent, motionDuration, useIsReducedMotion } from "@/utils/motion";
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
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
  const isReducedMotion = useIsReducedMotion();

  useEffect(() => {
    const duration = motionDuration(MOTION.modal, isReducedMotion);
    if (duration === 0) {
      progress.value = targetPercent;
      return;
    }
    progress.value = withTiming(targetPercent, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [targetPercent, isReducedMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  return (
    <View
      style={{
        height,
        backgroundColor,
        borderRadius: height / 2,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[{ backgroundColor: color, height: "100%" }, fillStyle]}
      />
    </View>
  );
};
