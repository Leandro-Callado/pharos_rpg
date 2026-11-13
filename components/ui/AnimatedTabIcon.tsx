import { MOTION } from "@/constants/design-tokens";
import { motionDuration, SPRING_PRESS, useIsReducedMotion } from "@/utils/motion";
import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

interface AnimatedTabIconProps {
  focused: boolean;
  color: string;
  children: React.ReactNode;
}

/**
 * Animates bottom-tab icon focus (spring bounce, subtle lift, and active bar)
 * while keeping opacity at 1 and respecting reduced motion.
 */
export function AnimatedTabIcon({ focused, color, children }: AnimatedTabIconProps) {
  const isReducedMotion = useIsReducedMotion();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(focused ? -1.5 : 0);
  const indicatorScale = useSharedValue(focused ? 1 : 0);
  const prevFocusedRef = useRef(focused);

  useEffect(() => {
    const duration = motionDuration(MOTION.press, isReducedMotion);
    if (duration === 0) {
      scale.value = 1;
      translateY.value = focused ? -1.5 : 0;
      indicatorScale.value = focused ? 1 : 0;
      prevFocusedRef.current = focused;
      return;
    }

    if (focused && !prevFocusedRef.current) {
      scale.value = withSequence(
        withTiming(1.16, { duration, easing: Easing.out(Easing.cubic) }),
        withTiming(1.06, SPRING_PRESS),
      );
      translateY.value = withTiming(-1.5, { duration: MOTION.exit, easing: Easing.out(Easing.cubic) });
      indicatorScale.value = withTiming(1, { duration: MOTION.exit, easing: Easing.out(Easing.cubic) });
    } else if (!focused && prevFocusedRef.current) {
      scale.value = withTiming(1, { duration: MOTION.exit, easing: Easing.out(Easing.quad) });
      translateY.value = withTiming(0, { duration: MOTION.exit, easing: Easing.out(Easing.quad) });
      indicatorScale.value = withTiming(0, { duration, easing: Easing.in(Easing.quad) });
    }
    prevFocusedRef.current = focused;
  }, [focused, isReducedMotion, scale, translateY, indicatorScale]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const indicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: indicatorScale.value }],
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View style={iconAnimStyle}>{children}</Animated.View>
      <Animated.View
        style={[
          styles.indicator,
          { backgroundColor: color },
          indicatorAnimStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  indicator: {
    width: 18,
    height: 2,
    borderRadius: 1,
    marginTop: 2,
  },
});
