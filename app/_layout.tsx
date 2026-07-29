import { Stack } from "expo-router";
import * as NavigationBar from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { Suspense, useEffect, useRef } from "react";
import { Animated, Platform } from "react-native";
import { initDatabase } from "../src/database/dbSetup";
import { colors } from "@/src/theme";
import { AnimatedSplash } from "@/components/animated-splash";

SplashScreen.preventAutoHideAsync().catch(() => {
  // Fast refresh and web can reach this after the native splash was hidden.
});

const MIN_SPLASH_DURATION = 1900;

const initializeDatabase = async (
  db: Parameters<typeof initDatabase>[0],
) => {
  const startedAt = Date.now();
  await initDatabase(db);
  const remainingTime = MIN_SPLASH_DURATION - (Date.now() - startedAt);
  if (remainingTime > 0) {
    await new Promise((resolve) => setTimeout(resolve, remainingTime));
  }
};

function AppContent() {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start();

    if (Platform.OS === "android") {
      NavigationBar.setVisibilityAsync("hidden").catch(() => {
        // Some Android gesture-navigation modes do not expose this control.
      });
    }
  }, [opacity]);

  return (
    <Animated.View style={{ flex: 1, opacity }}>
      <StatusBar style="dark" backgroundColor={colors.background} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </Animated.View>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={<AnimatedSplash />}>
      <SQLiteProvider
        databaseName="quanlykho.db"
        onInit={initializeDatabase}
        useSuspense
      >
        <AppContent />
      </SQLiteProvider>
    </Suspense>
  );
}
