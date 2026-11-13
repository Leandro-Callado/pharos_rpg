// app/(tabs)/_layout.tsx
import { AnimatedTabBar } from "@/components/ui/AnimatedTabBar";
import { HeaderThemeControls } from "@/components/ui/HeaderThemeControls";
import { TabScreenTransition } from "@/components/ui/TabScreenTransition";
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
      tabBar={(props) => <AnimatedTabBar {...props} role="player" />}
      screenLayout={({ children }) => (
        <TabScreenTransition>{children}</TabScreenTransition>
      )}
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
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="my-campaigns" options={{ href: null, title: "Campanhas" }} />
      <Tabs.Screen
        name="combat"
        options={{
          title: "Combate",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="shield-half" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: "Inventário",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="biography"
        options={{
          title: "Biografia",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grimoire"
        options={{
          title: "Grimório",
          href: canUseMagic ? "/grimoire" : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="book" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="dices"
        options={{
          title: "Dados",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="dice" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="session-combat"
        options={{
          title: "Turnos",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="wifi" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="pet"
        options={{
          title: "Pet",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="paw" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
