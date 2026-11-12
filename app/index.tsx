// app/index.tsx
//
// Tela de escolha de papel. Era a única tela cega ao tema: declarava
// `#121212`/`#1e1e1e`/`#fff` fora de qualquer paleta. Agora segue o kit:
// fundo, cards e filetes vêm da paleta ativa, e o card do mestre usa o fill
// próprio do mestre (`gmFill`), não o `primary` do jogador.
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { SPACE, RADIUS, TYPE, type Palette } from "@/constants/design-tokens";

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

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
        <TouchableOpacity
          style={styles.card}
          onPress={handleSelectPlayer}
          activeOpacity={0.8}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="person" size={40} color={colors.success} />
          </View>
          <Text style={styles.roleTitle}>Jogador</Text>
          <Text style={styles.roleDesc}>
            Gerencie sua ficha, inventário e magias.
          </Text>
        </TouchableOpacity>

        {/* Card Mestre */}
        <TouchableOpacity
          style={styles.card}
          onPress={handleSelectGM}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.gmFill }]}>
            <MaterialCommunityIcons name="crown" size={40} color={colors.onGmFill} />
          </View>
          <Text style={styles.roleTitle}>Mestre</Text>
          <Text style={styles.roleDesc}>
            Gerencie combates, NPCs e segredos.
          </Text>
        </TouchableOpacity>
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
