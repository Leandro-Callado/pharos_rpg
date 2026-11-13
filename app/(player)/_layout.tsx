// app/(tabs)/_layout.tsx
import { AnimatedTabIcon } from "@/components/ui/AnimatedTabIcon";
import { HeaderThemeControls } from "@/components/ui/HeaderThemeControls";
import { triggerHaptic } from "@/utils/motion";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";

// Contextos
import { useTheme } from "@/context/ThemeContext"; // <--- Importe o Tema

export default function TabLayout() {
  // Pegamos as cores aqui no Layout
  const { colors } = useTheme();

  // Lógica para esconder Grimório (mantida)
  // const canUseMagic = MAGIC_CLASSES.includes(character.class);
  const canUseMagic = true;

  return (
    <Tabs
      screenListeners={{
        tabPress: () => triggerHaptic("selection"),
      }}
      screenOptions={{
        animation: "none",
        sceneStyle: { backgroundColor: colors.background },
        // --- CORES DA TAB BAR (Inferior) ---
        tabBarStyle: {
          backgroundColor: colors.surface, // Fundo da barra
          borderTopColor: colors.border, // Borda fina no topo da barra
        },
        tabBarActiveTintColor: colors.primary, // Cor do ícone ativo
        tabBarInactiveTintColor: colors.textSecondary, // Cor do ícone inativo

        // --- CORES DO HEADER (Superior) ---
        headerStyle: {
          backgroundColor: colors.background, // Fundo do cabeçalho
          // No Android, remove a sombra "feia" padrão se quiser um visual flat:
          elevation: 0,
          // shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.text, // Cor do Título e botões de voltar
        headerTitleStyle: {
          fontWeight: "bold",
        },

        // --- CONTROLES DE TEMA NO TOPO (Direita) ---
        headerRight: () => <HeaderThemeControls role="player" />,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Geral",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="person" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen name="my-campaigns" options={{ href: null, title: "Campanhas" }} />
      <Tabs.Screen
        name="combat"
        options={{
          title: "Combate",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="shield-half" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: "Inventário",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="briefcase" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="biography"
        options={{
          title: "Biografia",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="document-text" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="grimoire"
        options={{
          title: "Grimório",
          href: canUseMagic ? "/grimoire" : null,
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="book" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="dices"
        options={{
          title: "Dados",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="dice" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="session-combat"
        options={{
          title: "Turnos",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="wifi" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="pet"
        options={{
          title: "Pet",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="paw" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
    </Tabs>
  );
}
