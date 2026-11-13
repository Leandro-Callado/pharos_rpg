import { SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { useIsReducedMotion } from "@/utils/motion";
import { computeRingCircumference } from "@/utils/motionMath";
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
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SPLASH_IMAGE = require("../../assets/images/splash-icon.png");
const SPLASH_RING_SIZE = 224;
const SPLASH_RING_RADIUS = 104;
const SPLASH_RING_CIRCUMFERENCE = computeRingCircumference(SPLASH_RING_RADIUS);

const RING_START_DELAY_MS = 180;
const RING_DRAW_MS = 1150;
const PULSE_UP_MS = 520;
const PULSE_SETTLE_MS = 320;
const HOLD_MS = 220;
const EXIT_SLIDE_MS = 420;
const TOTAL_SPLASH_MS =
  RING_START_DELAY_MS + RING_DRAW_MS + HOLD_MS + EXIT_SLIDE_MS;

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

  const logoScale = useSharedValue(1);
  const ringScale = useSharedValue(isReducedMotion ? 1 : 0.84);
  const ringDashOffset = useSharedValue(
    isReducedMotion ? 0 : SPLASH_RING_CIRCUMFERENCE,
  );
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

    logoScale.value = withDelay(
      RING_START_DELAY_MS,
      withSequence(
        withTiming(1.06, {
          duration: PULSE_UP_MS,
          easing: Easing.out(Easing.cubic),
        }),
        withTiming(1, {
          duration: PULSE_SETTLE_MS,
          easing: Easing.inOut(Easing.quad),
        }),
      ),
    );

    ringScale.value = withDelay(
      RING_START_DELAY_MS,
      withSequence(
        withTiming(1.12, {
          duration: PULSE_UP_MS,
          easing: Easing.out(Easing.cubic),
        }),
        withTiming(1, {
          duration: PULSE_SETTLE_MS,
          easing: Easing.inOut(Easing.quad),
        }),
      ),
    );

    ringDashOffset.value = withDelay(
      RING_START_DELAY_MS,
      withTiming(0, {
        duration: RING_DRAW_MS,
        easing: Easing.inOut(Easing.cubic),
      }),
    );

    curtainY.value = withDelay(
      RING_START_DELAY_MS + RING_DRAW_MS + HOLD_MS,
      withTiming(-slideDistance, {
        duration: EXIT_SLIDE_MS,
        easing: Easing.in(Easing.cubic),
      }),
    );

    const timer = setTimeout(onFinish, TOTAL_SPLASH_MS + 40);
    return () => clearTimeout(timer);
  }, [
    isReducedMotion,
    height,
    logoScale,
    ringScale,
    ringDashOffset,
    curtainY,
    onFinish,
  ]);

  const curtainAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: curtainY.value }],
  }));

  const logoAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const ringAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  const ringStrokeAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: ringDashOffset.value,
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
          <Animated.View style={[styles.haloRingWrap, ringAnimStyle]}>
            <Svg
              width={SPLASH_RING_SIZE}
              height={SPLASH_RING_SIZE}
              viewBox={`0 0 ${SPLASH_RING_SIZE} ${SPLASH_RING_SIZE}`}
              style={styles.svgRotated}
            >
              <Defs>
                <LinearGradient
                  id="pharosRingGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor={colors.gold} stopOpacity="1" />
                  <Stop
                    offset="50%"
                    stopColor={colors.primary}
                    stopOpacity="0.85"
                  />
                  <Stop offset="100%" stopColor={colors.gold} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Circle
                cx={SPLASH_RING_SIZE / 2}
                cy={SPLASH_RING_SIZE / 2}
                r={SPLASH_RING_RADIUS}
                stroke={colors.border}
                strokeWidth={1}
                fill="none"
              />
              <AnimatedCircle
                cx={SPLASH_RING_SIZE / 2}
                cy={SPLASH_RING_SIZE / 2}
                r={SPLASH_RING_RADIUS}
                stroke="url(#pharosRingGrad)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={`${SPLASH_RING_CIRCUMFERENCE}`}
                animatedProps={ringStrokeAnimatedProps}
                fill="none"
              />
            </Svg>
          </Animated.View>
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
      width: SPLASH_RING_SIZE,
      height: SPLASH_RING_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    haloRingWrap: {
      position: "absolute",
      width: SPLASH_RING_SIZE,
      height: SPLASH_RING_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    svgRotated: {
      transform: [{ rotate: "-90deg" }],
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
