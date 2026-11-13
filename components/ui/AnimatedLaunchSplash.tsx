import { SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { useIsReducedMotion } from "@/utils/motion";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const SPLASH_IMAGE = require("../../assets/images/splash-icon.png");

const PULSE_UP_MS = 420;
const PULSE_SETTLE_MS = 240;
const HOLD_MS = 420;
const EXIT_SLIDE_MS = 420;
const TOTAL_SPLASH_MS = PULSE_UP_MS + PULSE_SETTLE_MS + HOLD_MS + EXIT_SLIDE_MS;

export interface AnimatedLaunchSplashProps {
  onFinish: () => void;
}

/**
 * Overlay de inicialização contínua a partir da splash nativa.
 * Anima apenas transformações (`scale` e `translateY`), mantendo
 * `OPACITY_BASELINE = 0`, e encerra instantaneamente quando Reduzir Movimento está ativo.
 */
export function AnimatedLaunchSplash({ onFinish }: AnimatedLaunchSplashProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const isReducedMotion = useIsReducedMotion();
  const { height } = useWindowDimensions();
  const hiddenNativeRef = useRef(false);

  const logoScale = useSharedValue(isReducedMotion ? 1 : 0.94);
  const ringScale = useSharedValue(isReducedMotion ? 1 : 0.84);
  const curtainY = useSharedValue(0);

  const hideNativeSplash = () => {
    if (hiddenNativeRef.current) return;
    hiddenNativeRef.current = true;
    if (Platform.OS !== "web") {
      SplashScreen.hideAsync().catch(() => {});
    }
  };

  useEffect(() => {
    hideNativeSplash();

    if (isReducedMotion) {
      onFinish();
      return;
    }

    const slideDistance = Math.max(height || 900, 900);

    logoScale.value = withSequence(
      withTiming(1.06, {
        duration: PULSE_UP_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(1, {
        duration: PULSE_SETTLE_MS,
        easing: Easing.inOut(Easing.quad),
      }),
    );

    ringScale.value = withSequence(
      withTiming(1.12, {
        duration: PULSE_UP_MS,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(1, {
        duration: PULSE_SETTLE_MS,
        easing: Easing.inOut(Easing.quad),
      }),
    );

    curtainY.value = withDelay(
      PULSE_UP_MS + PULSE_SETTLE_MS + HOLD_MS,
      withTiming(-slideDistance, {
        duration: EXIT_SLIDE_MS,
        easing: Easing.in(Easing.cubic),
      }),
    );

    const timer = setTimeout(onFinish, TOTAL_SPLASH_MS + 40);
    return () => clearTimeout(timer);
  }, [isReducedMotion, height, logoScale, ringScale, curtainY, onFinish]);

  const curtainAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: curtainY.value }],
  }));

  const logoAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const ringAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  return (
    <Animated.View
      onLayout={hideNativeSplash}
      style={[styles.overlay, curtainAnimStyle]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.center}>
        <View style={styles.logoFrame}>
          <Animated.View style={[styles.haloRing, ringAnimStyle]} />
          <Animated.View style={logoAnimStyle}>
            <Image
              source={SPLASH_IMAGE}
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>
        </View>
        <Text style={styles.brandTitle}>PHAROS RPG</Text>
      </View>
    </Animated.View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 999,
    },
    center: {
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.md,
    },
    logoFrame: {
      width: 224,
      height: 224,
      alignItems: "center",
      justifyContent: "center",
    },
    haloRing: {
      position: "absolute",
      width: 224,
      height: 224,
      borderRadius: 112,
      borderWidth: 2,
      borderColor: colors.gold,
    },
    logo: {
      width: 200,
      height: 200,
    },
    brandTitle: {
      marginTop: SPACE.sm,
      fontSize: TYPE.h1,
      fontWeight: "800",
      letterSpacing: 4,
      color: colors.text,
    },
  });
