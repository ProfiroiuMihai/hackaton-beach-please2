import { Anton_400Regular } from "@expo-google-fonts/anton";
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
  Montserrat_900Black,
  useFonts,
} from "@expo-google-fonts/montserrat";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NetProvider } from "@/lib/net";
import { SessionProvider, useSession } from "@/lib/session";
import { C } from "@/theme";

SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.brand, text: C.text, border: C.line } };

export default function RootLayout() {
  const [fonts] = useFonts({
    Anton_400Regular,
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    Montserrat_900Black,
  });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <SessionProvider>
            <Gate fontsReady={fonts}>
              <NetProvider>
                <StatusBar style="light" />
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="join" options={{ presentation: "modal" }} />
                </Stack>
              </NetProvider>
            </Gate>
          </SessionProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// Keeps the splash screen up until the fonts and the saved session are loaded.
function Gate({ fontsReady, children }: { fontsReady: boolean; children: React.ReactNode }) {
  const { ready } = useSession();
  const go = fontsReady && ready;
  useEffect(() => {
    if (go) SplashScreen.hideAsync();
  }, [go]);
  return go ? children : null;
}
