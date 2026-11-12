import { SPRING_PRESS, triggerHaptic, useIsReducedMotion, type HapticKind } from "@/utils/motion";
import React from "react";
import {
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const webPointer: ViewStyle = Platform.OS === "web" ? ({ cursor: "pointer" } as ViewStyle) : {};
const webNoSelect: ViewStyle = Platform.OS === "web" ? ({ userSelect: "none" } as ViewStyle) : {};

export interface ScalePressableProps extends Omit<PressableProps, "style"> {
  haptic?: HapticKind | false;
  pressScale?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Botão interativo com escala de toque (sem `opacity < 1`, respeitando
 * `OPACITY_BASELINE = 0`) e feedback háptico opcional no mobile.
 */
export const ScalePressable = ({
  haptic = "light",
  pressScale = 0.97,
  children,
  style,
  disabled,
  onPressIn,
  onPressOut,
  ...props
}: ScalePressableProps) => {
  const scale = useSharedValue(1);
  const isReducedMotion = useIsReducedMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (e: GestureResponderEvent) => {
    if (!disabled) {
      if (!isReducedMotion) {
        scale.value = withTiming(pressScale, SPRING_PRESS);
      }
      if (haptic) triggerHaptic(haptic);
    }
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    if (!isReducedMotion) {
      scale.value = withTiming(1, SPRING_PRESS);
    }
    onPressOut?.(e);
  };

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...props}
      style={[
        !disabled && webPointer,
        webNoSelect,
        style,
        animatedStyle,
      ]}
    >
      {children}
    </AnimatedPressable>
  );
};
