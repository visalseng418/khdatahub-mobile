import { create } from 'zustand';
import axios from 'axios';
import { Platform } from 'react-native';
import { User, AuthResponse } from '@/types';
import { secureStorage } from '@/utils/secure-storage';
import { authApi } from '@/api/auth.api';
import { API_BASE_URL } from '@/api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  initializeAuth: () => Promise<void>;
  login: (authResponse: AuthResponse) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: Partial<User>) => Promise<void>;
  setTokens: (accessToken: string, refreshToken?: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  isInitialized: false,

  initializeAuth: async () => {
    try {
      set({ isLoading: true });
      const [accessToken, refreshToken, cachedUser] = await Promise.all([
        secureStorage.getAccessToken(),
        secureStorage.getRefreshToken(),
        secureStorage.getUserData<User>(),
      ]);

      if (accessToken) {
        set({
          accessToken,
          refreshToken,
          user: cachedUser,
          isAuthenticated: true,
        });

        // Try syncing latest user data from server in background
        try {
          if (!accessToken.startsWith('demo_')) {
            const freshUser = await authApi.getMe();
            set({ user: freshUser });
            await secureStorage.setUserData(freshUser);
          }
        } catch (err) {
          console.warn('[authStore] Background user profile fetch failed:', err);
        }
      } else if (Platform.OS === 'web') {
        // On web, Google OAuth callback sets an HttpOnly refresh_token cookie and redirects back.
        // Exchange that cookie for an accessToken + user on load.
        try {
          const res = await axios.post<{ accessToken: string; refreshToken?: string; user: User }>(
            `${API_BASE_URL}/auth/refresh`,
            {},
            { withCredentials: true }
          );
          if (res.data?.accessToken && res.data?.user) {
            await get().login({
              user: res.data.user,
              accessToken: res.data.accessToken,
              refreshToken: res.data.refreshToken,
            });
            return;
          }
        } catch {
          // Not logged in via cookie yet
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      } else {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      }
    } catch (error) {
      console.warn('[authStore] Failed to initialize auth:', error);
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      });
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  login: async (authResponse: AuthResponse) => {
    const { user, accessToken, refreshToken } = authResponse;

    await secureStorage.setTokens(accessToken, refreshToken);
    await secureStorage.setUserData(user);

    set({
      user,
      accessToken,
      refreshToken: refreshToken || null,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  loginDemo: async () => {
    const demoData = authApi.createDemoUser();
    await get().login(demoData);
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Continue cleanup regardless
    } finally {
      await secureStorage.clearAll();
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      });
    }
  },

  updateUser: async (updatedFields: Partial<User>) => {
    const currentUser = get().user;
    if (!currentUser) return;

    const merged = { ...currentUser, ...updatedFields };
    set({ user: merged });
    await secureStorage.setUserData(merged);
  },

  setTokens: async (accessToken: string, refreshToken?: string) => {
    await secureStorage.setTokens(accessToken, refreshToken);
    set({
      accessToken,
      refreshToken: refreshToken || get().refreshToken,
      isAuthenticated: true,
    });
  },
}));
