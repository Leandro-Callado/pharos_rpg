import { AnimatedTabIcon } from "@/components/ui/AnimatedTabIcon";
import { HeaderThemeControls } from "@/components/ui/HeaderThemeControls";
import { useTheme } from "@/context/ThemeContext";
import { triggerHaptic } from "@/utils/motion";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function GMLayout() {
  const { colors } = useTheme();

  // O mestre tem tinta própria (docs/IDENTIDADE_VISUAL.md §19): vinho, não o
  // `primary` do jogador, que em E escuro é periwinkle.
  const gmColor = colors.gmAccent;

  return (
    <Tabs
      screenListeners={{
        tabPress: () => triggerHaptic("selection"),
      }}
      screenOptions={{
        animation: "none",
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: gmColor,
        tabBarInactiveTintColor: colors.textSecondary,
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.text,
        headerRight: () => <HeaderThemeControls role="gm" />,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Painel",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <MaterialCommunityIcons name="crown" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{
          title: "Campanhas",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="map" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="npcs"
        options={{
          title: "Bestiário",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <Ionicons name="people" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="combat"
        options={{
          title: "Combate",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <MaterialCommunityIcons
                name="sword-cross"
                size={24}
                color={color}
              />
            </AnimatedTabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="gm-combat-screen"
        options={{
          title: "Turnos",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon focused={focused} color={color}>
              <MaterialCommunityIcons name="dice-d20" size={24} color={color} />
            </AnimatedTabIcon>
          ),
        }}
      />
    </Tabs>
  );
}
