import { ScalePressable } from "@/components/ui/ScalePressable";
import { MOTION } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { motionDuration, useIsReducedMotion } from "@/utils/motion";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const DICES_TOP_ROW = [4, 6, 8, 10];
const DICES_BOTTOM_ROW = [12, 20, 100];

interface DiceRollerProps {
  onRoll: (sides: number, result: number) => void;
  color?: string;
  inkColor?: string;
  compact?: boolean;
}

interface DiceButtonProps {
  sides: number;
  btnColor: string;
  textColor: string;
  singleRow: boolean;
  compact: boolean;
  onRoll: (sides: number, result: number) => void;
  styles: ReturnType<typeof getStyles>;
}

const DiceButton = ({
  sides,
  btnColor,
  textColor,
  singleRow,
  compact,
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
          size={singleRow && compact ? 22 : 26}
          color={textColor}
        />
      </Animated.View>
      <Text
        style={[
          styles.diceText,
          singleRow && compact && styles.diceTextCompact,
          { color: textColor },
        ]}
      >
        D{sides}
      </Text>
    </ScalePressable>
  );
};

export const DiceRoller = ({ onRoll, color, inkColor, compact = false }: DiceRollerProps) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const singleRow = containerWidth > 0 ? containerWidth >= 420 : width >= 1120;
  const styles = useMemo(() => getStyles(singleRow, compact), [singleRow, compact]);
  const btnColor = color || colors.primary;
  const textColor = inkColor || colors.onPrimary;

  const renderTile = (d: number) => (
    <DiceButton
      key={d}
      sides={d}
      btnColor={btnColor}
      textColor={textColor}
      singleRow={singleRow}
      compact={compact}
      onRoll={onRoll}
      styles={styles}
    />
  );

  return (
    <View
      style={styles.stack}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {singleRow ? (
        <View style={styles.row}>{[...DICES_TOP_ROW, ...DICES_BOTTOM_ROW].map(renderTile)}</View>
      ) : (
        <>
          <View style={styles.row}>{DICES_TOP_ROW.map(renderTile)}</View>
          <View style={styles.row}>{DICES_BOTTOM_ROW.map(renderTile)}</View>
        </>
      )}
    </View>
  );
};

const getStyles = (singleRow: boolean, compact: boolean) =>
  StyleSheet.create({
    stack: {
      gap: compact ? 8 : 10,
    },
    row: {
      flexDirection: "row",
      gap: singleRow ? (compact ? 6 : 8) : 10,
      justifyContent: "center",
    },
    diceBtn: {
      flex: singleRow ? 1 : 0,
      width: singleRow ? undefined : "22%",
      minWidth: singleRow ? 0 : 72,
      height: singleRow ? (compact ? 64 : 76) : 74,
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
    diceTextCompact: {
      marginTop: 3,
      fontSize: 12,
    },
  });
