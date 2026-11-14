import { useTheme } from "@/context/ThemeContext";
import { motionDuration, useIsReducedMotion } from "@/utils/motion";
import {
  clampPercent,
  computeRingCircumference,
  computeRingStrokeOffset,
} from "@/utils/motionMath";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface StatRingProps {
  current: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  children?: React.ReactNode;
}

/**
 * Reusable animated SVG circular progress ring driven by `strokeDashoffset` on the UI thread.
 */
export function StatRing({
  current,
  max,
  size = 64,
  strokeWidth = 6,
  color,
  trackColor,
  children,
}: StatRingProps) {
  const { colors } = useTheme();
  const isReducedMotion = useIsReducedMotion();

  const center = size / 2;
  const radius = Math.max(1, center - strokeWidth / 2);
  const circumference = computeRingCircumference(radius);
  const pct = clampPercent(current, max);
  const targetOffset = computeRingStrokeOffset(pct, circumference);

  const dashOffset = useSharedValue(targetOffset);

  useEffect(() => {
    const duration = motionDuration(280, isReducedMotion);
    if (duration === 0) {
      dashOffset.value = targetOffset;
    } else {
      dashOffset.value = withTiming(targetOffset, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [targetOffset, isReducedMotion, dashOffset]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={styles.svgRotated}
      >
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor ?? colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          animatedProps={animatedProps}
          fill="none"
        />
      </Svg>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  svgRotated: {
    transform: [{ rotate: "-90deg" }],
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
