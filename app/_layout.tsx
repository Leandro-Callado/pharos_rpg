// app/_layout.tsx
import { AnimatedLaunchSplash } from "@/components/ui/AnimatedLaunchSplash";
import { AlertProvider } from "@/context/AlertContext";
import { CampaignAuthProvider } from "@/context/CampaignAuthContext";
import { CampaignProvider } from "@/context/CampaignContext";
import { CharacterProvider } from "@/context/CharacterContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { WebSocketProvider } from "@/context/WebSocketContext";
import { useIsReducedMotion } from "@/utils/motion";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

if (Platform.OS !== "web") {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}

function RootNavigator({
  splashDone,
  onSplashFinish,
}: {
  splashDone: boolean;
  onSplashFinish: () => void;
}) {
  const { colors, isDark } = useTheme();
  const isReducedMotion = useIsReducedMotion();

  const navTheme = useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      dark: isDark,
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.error,
      },
    }),
    [colors, isDark],
  );

  return (
    <NavigationThemeProvider value={navTheme}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: isReducedMotion ? "none" : "fade_from_bottom",
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(player)" />
          <Stack.Screen name="(gm)" />
        </Stack>
        {!splashDone && <AnimatedLaunchSplash onFinish={onSplashFinish} />}
      </View>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  // Splash animada faz handoff da splash nativa (iOS/Android); na web causava
  // mismatch de IDs do Reanimated durante a hidratação do HTML estático.
  const [splashDone, setSplashDone] = useState(Platform.OS === "web");
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AlertProvider>
          <CharacterProvider>
            <CampaignAuthProvider>
              <CampaignProvider>
                <WebSocketProvider>
                  <RootNavigator
                    splashDone={splashDone}
                    onSplashFinish={handleSplashFinish}
                  />
                </WebSocketProvider>
              </CampaignProvider>
            </CampaignAuthProvider>
          </CharacterProvider>
        </AlertProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
