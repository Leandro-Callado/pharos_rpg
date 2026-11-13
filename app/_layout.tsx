// app/_layout.tsx
import { AnimatedLaunchSplash } from "@/components/ui/AnimatedLaunchSplash";
import { AlertProvider } from "@/context/AlertContext";
import { CampaignAuthProvider } from "@/context/CampaignAuthContext";
import { CampaignProvider } from "@/context/CampaignContext";
import { CharacterProvider } from "@/context/CharacterContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { WebSocketProvider } from "@/context/WebSocketContext";
import { useIsReducedMotion } from "@/utils/motion";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useState } from "react";
import { Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

if (Platform.OS !== "web") {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}

export default function RootLayout() {
  const isReducedMotion = useIsReducedMotion();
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
                  <View style={{ flex: 1 }}>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        animation: isReducedMotion ? "none" : "fade_from_bottom",
                      }}
                    >
                      <Stack.Screen name="index" />
                      <Stack.Screen name="(player)" />
                      <Stack.Screen name="(gm)" />
                    </Stack>
                    {!splashDone && (
                      <AnimatedLaunchSplash onFinish={handleSplashFinish} />
                    )}
                  </View>
                </WebSocketProvider>
              </CampaignProvider>
            </CampaignAuthProvider>
          </CharacterProvider>
        </AlertProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
