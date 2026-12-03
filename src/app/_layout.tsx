import React, { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth.store';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  useEffect(() => {
    try {
      Appearance.setColorScheme?.('light');
    } catch {
      // Ignore if unsupported on platform
    }
  }, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            retry: 2,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    initializeAuth()
      .catch((err) => console.warn('Auth init failed:', err))
      .finally(async () => {
        try {
          await SplashScreen.hideAsync();
        } catch {
          // Splash screen might already be hidden
        }
      });
  }, [initializeAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="dataset/[slug]" />
          <Stack.Screen name="user/[id]" />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
