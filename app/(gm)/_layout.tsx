import { DesktopGmSidebar } from "@/components/gm/DesktopGmSidebar";
import { AnimatedTabBar } from "@/components/ui/AnimatedTabBar";
import { HeaderThemeControls } from "@/components/ui/HeaderThemeControls";
import { TabScreenTransition } from "@/components/ui/TabScreenTransition";
import { useTheme } from "@/context/ThemeContext";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useWindowDimensions, View } from "react-native";

export default function GMLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;

  // O mestre tem tinta própria (docs/IDENTIDADE_VISUAL.md §19): vinho, não o
  // `primary` do jogador, que em E escuro é periwinkle.
  const gmColor = colors.gmAccent;

  return (
    <View
      style={{
        flex: 1,
        flexDirection: isDesktop ? "row" : "column",
        backgroundColor: colors.background,
      }}
    >
      {isDesktop && <DesktopGmSidebar />}
      <View style={{ flex: 1 }}>
        <Tabs
          backBehavior="history"
          tabBar={(props) =>
            isDesktop ? null : <AnimatedTabBar {...props} role="gm" />
          }
          screenLayout={({ children }) => (
            <TabScreenTransition>{children}</TabScreenTransition>
          )}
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
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="crown" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{
          title: "Campanhas",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="npcs"
        options={{
          title: "Bestiário",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="combat"
        options={{
          title: "Combate",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="sword-cross"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="gm-combat-screen"
        options={{
          title: "Turnos",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="dice-d20" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
      </View>
    </View>
  );
}
