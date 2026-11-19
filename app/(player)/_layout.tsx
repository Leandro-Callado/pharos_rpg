// app/(tabs)/_layout.tsx
import { AnimatedTabBar } from "@/components/ui/AnimatedTabBar";
import { HeaderThemeControls } from "@/components/ui/HeaderThemeControls";
import { TabScreenTransition } from "@/components/ui/TabScreenTransition";
import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { TouchableOpacity } from "react-native";

// Contextos
import { useCampaign } from "@/context/CampaignContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext"; // <--- Importe o Tema
import { useWebSocket } from "@/context/WebSocketContext";
import { generateSafeId } from "@/utils/stringUtils";

export default function TabLayout() {
  // Pegamos as cores aqui no Layout
  const { colors } = useTheme();
  const router = useRouter();
  const { isConnected } = useWebSocket();
  const { combatants, activeTurnId } = useCampaign();
  const { character } = useCharacter();

  const renderBackButton = () => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace("/(player)/home");
      }}
      style={{ marginLeft: 12, padding: 6 }}
    >
      <Ionicons name="arrow-back" size={22} color={colors.text} />
    </TouchableOpacity>
  );

  const mySafeId = generateSafeId(character.name);
  const myPetSafeId = character.pet
    ? generateSafeId(`${character.name}_pet_${character.pet.name}`)
    : null;
  const isMyTurnInSession =
    isConnected &&
    Boolean(
      activeTurnId &&
        (activeTurnId === mySafeId || (myPetSafeId && activeTurnId === myPetSafeId)) &&
        combatants.some((c) => c.id === activeTurnId),
    );

  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => (
        <AnimatedTabBar
          {...props}
          role="player"
          badgeRoutes={isMyTurnInSession ? ["session-combat"] : undefined}
        />
      )}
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
          title: "Ficha",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="sheet-combat"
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
        name="session-combat"
        options={{
          title: "Sessão",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="wifi" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "Mais",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="ellipsis-horizontal" size={size} color={color} />
          ),
        }}
      />

      {/* Sub-telas acessadas por atalhos em Ficha, Combate, Sessão e Mais */}
      <Tabs.Screen
        name="biography"
        options={{
          href: null,
          title: "Perícias & Biografia",
          headerLeft: renderBackButton,
        }}
      />
      <Tabs.Screen
        name="grimoire"
        options={{
          href: null,
          title: "Grimório",
          headerLeft: renderBackButton,
        }}
      />
      <Tabs.Screen
        name="dices"
        options={{
          href: null,
          title: "Dados",
          headerLeft: renderBackButton,
        }}
      />
      <Tabs.Screen
        name="pet"
        options={{
          href: null,
          title: "Companheiro",
          headerLeft: renderBackButton,
        }}
      />
      <Tabs.Screen
        name="my-campaigns"
        options={{
          href: null,
          title: "Campanhas",
          headerLeft: renderBackButton,
        }}
      />
      <Tabs.Screen
        name="discoveries"
        options={{
          href: null,
          title: "Descobertas",
          headerLeft: renderBackButton,
        }}
      />
    </Tabs>
  );
}
