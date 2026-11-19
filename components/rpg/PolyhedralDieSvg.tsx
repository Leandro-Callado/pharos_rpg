import type { Palette } from "@/constants/design-tokens";
import { getDieGeometry, type DiceRollOutcome } from "@/utils/diceVisuals";
import {
  motionDuration,
  SPRING_TAB,
  useIsReducedMotion,
} from "@/utils/motion";
import { computeRingCircumference } from "@/utils/motionMath";
import React, { useEffect, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Line, Polygon } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface PolyhedralDieSvgProps {
  sides: number;
  displayText: string | number;
  isRolling?: boolean;
  spinKey?: number;
  impactKey?: number;
  outcome?: DiceRollOutcome;
  accentColor: string;
  colors: Palette;
  size?: number;
}

/**
 * Renderiza o poliedro vetorial correspondente ao dado (`d4`..`d100`) com giro 2.5D,
 * anel de progresso e pulso de impacto para críticos (`1` ou máximo natural).
 */
export function PolyhedralDieSvg({
  sides,
  displayText,
  isRolling = false,
  spinKey = 0,
  impactKey = 0,
  outcome = "normal",
  accentColor,
  colors,
  size = 132,
}: PolyhedralDieSvgProps) {
  const isReducedMotion = useIsReducedMotion();
  const geometry = useMemo(() => getDieGeometry(sides), [sides]);

  const ringRadius = Math.round(size * 0.46);
  const ringCircumference = useMemo(
    () => computeRingCircumference(ringRadius),
    [ringRadius],
  );

  const ringDashOffset = useSharedValue(ringCircumference);
  const dieRotate = useSharedValue(0);
  const dieScaleX = useSharedValue(1);
  const dieScaleY = useSharedValue(1);
  const dieBounceY = useSharedValue(0);
  const burstScale = useSharedValue(0.85);
  const burstOpacity = useSharedValue(0);

  const strokeColor =
    outcome === "critical"
      ? colors.success
      : outcome === "fumble"
        ? colors.error
        : accentColor;

  // Animação de giro e quique quando um lançamento inicia
  useEffect(() => {
    if (spinKey === 0) return;

    const totalMs = motionDuration(200, isReducedMotion);
    if (totalMs === 0) {
      dieRotate.value = 0;
      dieScaleX.value = 1;
      dieScaleY.value = 1;
      dieBounceY.value = 0;
      ringDashOffset.value = 0;
      return;
    }

    const q = Math.round(totalMs / 4);
    dieRotate.value = 0;
    dieRotate.value = withSequence(
      withTiming(190, { duration: q * 2, easing: Easing.out(Easing.quad) }),
      withTiming(372, { duration: q, easing: Easing.inOut(Easing.quad) }),
      withSpring(360, SPRING_TAB),
    );

    dieScaleX.value = withSequence(
      withTiming(0.74, { duration: q }),
      withTiming(1.1, { duration: q }),
      withTiming(0.86, { duration: q }),
      withSpring(1, SPRING_TAB),
    );

    dieScaleY.value = withSequence(
      withTiming(1.08, { duration: q }),
      withTiming(0.84, { duration: q }),
      withTiming(1.06, { duration: q }),
      withSpring(1, SPRING_TAB),
    );

    dieBounceY.value = withSequence(
      withTiming(-10, { duration: q, easing: Easing.out(Easing.cubic) }),
      withTiming(4, { duration: q, easing: Easing.in(Easing.cubic) }),
      withTiming(-4, { duration: q, easing: Easing.out(Easing.quad) }),
      withSpring(0, SPRING_TAB),
    );

    ringDashOffset.value = ringCircumference;
    ringDashOffset.value = withTiming(0, {
      duration: totalMs,
      easing: Easing.out(Easing.cubic),
    });
  }, [
    spinKey,
    isReducedMotion,
    ringCircumference,
    dieRotate,
    dieScaleX,
    dieScaleY,
    dieBounceY,
    ringDashOffset,
  ]);

  // Pulso de anel externo em resultados críticos (1 ou máximo do dado)
  useEffect(() => {
    if (impactKey === 0) return;

    const burstMs = motionDuration(280, isReducedMotion);
    if (burstMs === 0) {
      ringDashOffset.value = 0;
      burstOpacity.value = 0;
      return;
    }

    ringDashOffset.value = ringCircumference;
    ringDashOffset.value = withTiming(0, {
      duration: Math.round(burstMs * 0.7),
      easing: Easing.out(Easing.cubic),
    });

    burstScale.value = 0.86;
    burstOpacity.value = 0.9;
    burstScale.value = withTiming(1.28, {
      duration: burstMs,
      easing: Easing.out(Easing.cubic),
    });
    burstOpacity.value = withTiming(0, {
      duration: burstMs,
      easing: Easing.out(Easing.quad),
    });
  }, [
    impactKey,
    isReducedMotion,
    ringCircumference,
    ringDashOffset,
    burstScale,
    burstOpacity,
  ]);

  const ringAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: ringDashOffset.value,
  }));

  const dieMotionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: dieBounceY.value },
      { rotate: `${dieRotate.value}deg` },
      { scaleX: dieScaleX.value },
      { scaleY: dieScaleY.value },
    ],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [{ scale: burstScale.value }],
  }));

  const isD4 = geometry.sides === 4;
  const valueStr = String(displayText);
  const valueFontSize =
    valueStr.length >= 3 ? Math.round(size * 0.28) : Math.round(size * 0.36);

  return (
    <View style={[styles.root, { width: size, height: size }]}>
      {/* Onda expansiva para críticos e falhas críticas */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: strokeColor,
          },
          burstStyle,
        ]}
      />

      {/* Anel SVG de contorno e progresso */}
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={styles.ringLayer}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={ringRadius}
          stroke={colors.border}
          strokeWidth={2.5}
          fill={colors.inputBg}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={ringRadius}
          stroke={strokeColor}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray={`${ringCircumference}`}
          animatedProps={ringAnimatedProps}
          fill="none"
        />
      </Svg>

      {/* Silhueta do poliedro específico do dado */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dieLayer,
          { width: Math.round(size * 0.78), height: Math.round(size * 0.78) },
          dieMotionStyle,
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {geometry.isPercentile ? (
            <>
              <G x={-8} y={-6} scale={0.76}>
                <Polygon
                  points={geometry.outerPoints}
                  stroke={strokeColor}
                  strokeOpacity="0.45"
                  strokeWidth={2.5}
                  fill="none"
                />
                {geometry.facetLines.map((line, idx) => (
                  <Line
                    key={`p1-${idx}`}
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={strokeColor}
                    strokeOpacity="0.24"
                    strokeWidth={1.6}
                  />
                ))}
              </G>
              <G x={28} y={24} scale={0.76}>
                <Polygon
                  points={geometry.outerPoints}
                  stroke={strokeColor}
                  strokeOpacity="0.35"
                  strokeWidth={2.5}
                  fill="none"
                />
              </G>
            </>
          ) : (
            <G>
              <Polygon
                points={geometry.outerPoints}
                stroke={strokeColor}
                strokeOpacity={isRolling ? "0.7" : "0.45"}
                strokeWidth={2.6}
                strokeLinejoin="round"
                fill="none"
              />
              {geometry.facetLines.map((line, idx) => (
                <Line
                  key={idx}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={strokeColor}
                  strokeOpacity="0.22"
                  strokeWidth={1.5}
                />
              ))}
            </G>
          )}
        </Svg>
      </Animated.View>

      {/* Valor central sempre nítido e sem giro invertido */}
      <Text
        style={[
          styles.valueText,
          {
            color:
              outcome === "critical"
                ? colors.success
                : outcome === "fumble"
                  ? colors.error
                  : colors.text,
            fontSize: valueFontSize,
            marginTop: isD4 ? Math.round(size * 0.1) : 0,
          },
        ]}
      >
        {valueStr}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
  },
  burstRing: {
    position: "absolute",
    borderWidth: 3,
  },
  ringLayer: {
    position: "absolute",
    transform: [{ rotate: "-90deg" }],
  },
  dieLayer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  valueText: {
    fontWeight: "900",
    includeFontPadding: false,
    textAlign: "center",
  },
});
