import { useTheme } from "@/context/ThemeContext";
import { triggerHaptic, useIsReducedMotion } from "@/utils/motion";
import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

interface DamageEdgeOverlayProps {
  triggerKey: number;
}

/**
 * Full-screen crimson radial vignette pulse triggered on incoming online combat damage.
 */
export const DamageEdgeOverlay = ({ triggerKey }: DamageEdgeOverlayProps) => {
  const { colors } = useTheme();
  const isReducedMotion = useIsReducedMotion();
  const vignetteOpacity = useSharedValue(0);

  useEffect(() => {
    if (triggerKey <= 0) return;

    triggerHaptic("warning");

    if (isReducedMotion) {
      vignetteOpacity.value = 0;
      return;
    }

    vignetteOpacity.value = 0;
    vignetteOpacity.value = withSequence(
      withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) }),
      withTiming(0.35, { duration: 110, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.85, { duration: 100, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 300, easing: Easing.in(Easing.cubic) }),
    );
  }, [triggerKey, isReducedMotion, vignetteOpacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: vignetteOpacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.overlay, animatedStyle]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient
            id="damageEdgeVignette"
            cx="50%"
            cy="50%"
            rx="62%"
            ry="58%"
            fx="50%"
            fy="50%"
          >
            <Stop offset="45%" stopColor={colors.error} stopOpacity="0" />
            <Stop offset="82%" stopColor={colors.error} stopOpacity="0.26" />
            <Stop offset="100%" stopColor={colors.error} stopOpacity="0.72" />
          </RadialGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="url(#damageEdgeVignette)"
        />
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 990,
  },
});
