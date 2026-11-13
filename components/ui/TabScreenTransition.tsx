import { useTheme } from "@/context/ThemeContext";
import { motionDuration, useIsReducedMotion } from "@/utils/motion";
import { useIsFocused } from "@react-navigation/native";
import React, { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

interface TabScreenTransitionProps {
  children: React.ReactNode;
}

const ENTRANCE_OFFSET_Y = 8;
const ENTRANCE_MS = 160;

/**
 * Applies a subtle upward settle whenever a tab screen gains focus, keeping solid
 * background color and opacity 1 so screens never ghost across tab switches.
 */
export function TabScreenTransition({ children }: TabScreenTransitionProps) {
  const { colors } = useTheme();
  const isFocused = useIsFocused();
  const isReducedMotion = useIsReducedMotion();
  const translateY = useSharedValue(0);
  const prevFocusedRef = useRef(isFocused);

  useEffect(() => {
    if (isFocused && !prevFocusedRef.current) {
      const duration = motionDuration(ENTRANCE_MS, isReducedMotion);
      if (duration === 0) {
        translateY.value = 0;
      } else {
        translateY.value = ENTRANCE_OFFSET_Y;
        translateY.value = withTiming(0, {
          duration,
          easing: Easing.out(Easing.cubic),
        });
      }
    }
    prevFocusedRef.current = isFocused;
  }, [isFocused, isReducedMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: colors.background },
        animatedStyle,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
