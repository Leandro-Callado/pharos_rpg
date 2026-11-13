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

interface DamageEdgeOverlayProps {
  triggerKey: number;
}

/**
 * Non-interactive crimson perimeter pulse triggered on incoming online combat damage.
 */
export const DamageEdgeOverlay = ({ triggerKey }: DamageEdgeOverlayProps) => {
  const { colors } = useTheme();
  const isReducedMotion = useIsReducedMotion();
  const borderWidth = useSharedValue(0);

  useEffect(() => {
    if (triggerKey <= 0) return;

    triggerHaptic("warning");

    if (isReducedMotion) {
      borderWidth.value = 0;
      return;
    }

    borderWidth.value = 0;
    borderWidth.value = withSequence(
      withTiming(14, { duration: 90, easing: Easing.out(Easing.cubic) }),
      withTiming(4, { duration: 110, easing: Easing.inOut(Easing.quad) }),
      withTiming(10, { duration: 100, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 260, easing: Easing.in(Easing.cubic) }),
    );
  }, [triggerKey, isReducedMotion, borderWidth]);

  const animatedStyle = useAnimatedStyle(() => ({
    borderWidth: borderWidth.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.overlay,
        { borderColor: colors.error },
        animatedStyle,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 990,
  },
});
