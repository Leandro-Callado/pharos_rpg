import { ScalePressable } from "@/components/ui/ScalePressable";
import { MOTION } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { motionDuration, useIsReducedMotion } from "@/utils/motion";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const DICES = [4, 6, 8, 10, 12, 20, 100];

interface DiceRollerProps {
  onRoll: (sides: number, result: number) => void;
  color?: string;
  inkColor?: string;
}

interface DiceButtonProps {
  sides: number;
  btnColor: string;
  textColor: string;
  onRoll: (sides: number, result: number) => void;
  styles: ReturnType<typeof getStyles>;
}

const DiceButton = ({
  sides,
  btnColor,
  textColor,
  onRoll,
  styles,
}: DiceButtonProps) => {
  const tilt = useSharedValue(0);
  const isReducedMotion = useIsReducedMotion();

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${tilt.value}deg` }],
  }));

  const handlePress = () => {
    const stepMs = motionDuration(Math.round(MOTION.press / 2), isReducedMotion);
    if (stepMs > 0) {
      tilt.value = withSequence(
        withTiming(-12, { duration: stepMs }),
        withTiming(12, { duration: stepMs }),
        withTiming(0, { duration: stepMs }),
      );
    }
    const result = Math.floor(Math.random() * sides) + 1;
    onRoll(sides, result);
  };

  return (
    <ScalePressable
      haptic="medium"
      pressScale={0.93}
      accessibilityRole="button"
      accessibilityLabel={`Rolar D${sides}`}
      style={[styles.diceBtn, { backgroundColor: btnColor }]}
      onPress={handlePress}
    >
      <Animated.View style={iconAnimStyle}>
        <MaterialCommunityIcons
          name={sides === 100 ? "decagram-outline" : (`dice-d${sides}` as any)}
          size={32}
          color={textColor}
        />
      </Animated.View>
      <Text style={[styles.diceText, { color: textColor }]}>D{sides}</Text>
    </ScalePressable>
  );
};

export const DiceRoller = ({ onRoll, color, inkColor }: DiceRollerProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(), []);
  const btnColor = color || colors.primary;
  const textColor = inkColor || colors.onPrimary;

  return (
    <View style={styles.grid}>
      {DICES.map((d) => (
        <DiceButton
          key={d}
          sides={d}
          btnColor={btnColor}
          textColor={textColor}
          onRoll={onRoll}
          styles={styles}
        />
      ))}
    </View>
  );
};

const getStyles = () =>
  StyleSheet.create({
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      justifyContent: "center", // Centraliza os dados
    },
    diceBtn: {
      width: "30%", // 3 por linha aproximadamente
      aspectRatio: 1, // Mantém quadrado
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      elevation: 2,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 2,
    },
    diceText: {
      fontWeight: "bold",
      marginTop: 4,
      fontSize: 14,
    },
  });
