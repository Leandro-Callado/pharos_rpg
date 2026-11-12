// app/index.tsx
//
// Tela de escolha de papel. Era a única tela cega ao tema: declarava
// `#121212`/`#1e1e1e`/`#fff` fora de qualquer paleta. Agora segue o kit:
// fundo, cards e filetes vêm da paleta ativa, e o card do mestre usa o fill
// próprio do mestre (`gmFill`), não o `primary` do jogador.
import { ScalePressable } from "@/components/ui/ScalePressable";
import { MOTION, SPACE, RADIUS, TYPE, type Palette } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { motionDuration, SPRING_MODAL, useIsReducedMotion } from "@/utils/motion";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const isReducedMotion = useIsReducedMotion();

  const playerY = useSharedValue(isReducedMotion ? 0 : 16);
  const gmY = useSharedValue(isReducedMotion ? 0 : 16);

  useEffect(() => {
    const duration = motionDuration(MOTION.modal, isReducedMotion);
    if (duration === 0) {
      playerY.value = 0;
      gmY.value = 0;
      return;
    }
    playerY.value = withTiming(0, { ...SPRING_MODAL, duration });
    gmY.value = withDelay(60, withTiming(0, { ...SPRING_MODAL, duration }));
  }, [isReducedMotion, playerY, gmY]);

  const playerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: playerY.value }],
  }));
  const gmAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: gmY.value }],
  }));

  const handleSelectPlayer = () => {
    router.replace("/(player)/home"); // Redireciona para as abas de jogador
  };

  const handleSelectGM = () => {
    router.replace("/(gm)/dashboard"); // Redireciona para as abas de mestre
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PHAROS RPG</Text>
      <Text style={styles.subtitle}>Escolha seu caminho</Text>

      <View style={styles.cardContainer}>
        {/* Card Jogador */}
        <Animated.View style={playerAnimStyle}>
          <ScalePressable
            haptic="medium"
            style={styles.card}
            onPress={handleSelectPlayer}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="person" size={40} color={colors.success} />
            </View>
            <Text style={styles.roleTitle}>Jogador</Text>
            <Text style={styles.roleDesc}>
              Gerencie sua ficha, inventário e magias.
            </Text>
          </ScalePressable>
        </Animated.View>

        {/* Card Mestre */}
        <Animated.View style={gmAnimStyle}>
          <ScalePressable
            haptic="medium"
            style={styles.card}
            onPress={handleSelectGM}
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.gmFill }]}>
              <MaterialCommunityIcons name="crown" size={40} color={colors.onGmFill} />
            </View>
            <Text style={styles.roleTitle}>Mestre</Text>
            <Text style={styles.roleDesc}>
              Gerencie combates, NPCs e segredos.
            </Text>
          </ScalePressable>
        </Animated.View>
      </View>
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      padding: SPACE.xxl,
    },
    title: {
      fontSize: 42,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: SPACE.sm,
      letterSpacing: 4,
    },
    subtitle: {
      fontSize: TYPE.h2,
      color: colors.textSecondary,
      marginBottom: 60,
      textTransform: "uppercase",
    },
    cardContainer: {
      flexDirection: "row",
      gap: SPACE.md,
      width: "100%",
      justifyContent: "center",
    },
    card: {
      backgroundColor: colors.surface,
      width: 160,
      height: 220,
      borderRadius: 20,
      padding: SPACE.lg,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 5,
    },
    iconCircle: {
      width: 80,
      height: 80,
      borderRadius: RADIUS.pill,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: SPACE.lg,
      backgroundColor: colors.inputBg,
    },
    roleTitle: {
      fontSize: 20,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: SPACE.sm,
    },
    roleDesc: {
      fontSize: TYPE.label,
      color: colors.textSecondary,
      textAlign: "center",
    },
  });
