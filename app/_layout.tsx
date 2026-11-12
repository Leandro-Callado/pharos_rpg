// app/_layout.tsx
import { AlertProvider } from "@/context/AlertContext";
import { CampaignAuthProvider } from "@/context/CampaignAuthContext";
import { CampaignProvider } from "@/context/CampaignContext";
import { CharacterProvider } from "@/context/CharacterContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { WebSocketProvider } from "@/context/WebSocketContext";
import { useIsReducedMotion } from "@/utils/motion";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const isReducedMotion = useIsReducedMotion();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AlertProvider>
          <CharacterProvider>
            <CampaignAuthProvider>
              <CampaignProvider>
                <WebSocketProvider>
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
                </WebSocketProvider>
              </CampaignProvider>
            </CampaignAuthProvider>
          </CharacterProvider>
        </AlertProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
