import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'kh_datahub_access_token';
const REFRESH_TOKEN_KEY = 'kh_datahub_refresh_token';
const USER_KEY = 'kh_datahub_user_data';
const BOOKMARKS_KEY = 'kh_datahub_local_bookmarks';

async function isSecureStoreAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  return await SecureStore.isAvailableAsync();
}

export const secureStorage = {
  async setItem(key: string, value: string): Promise<void> {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        await SecureStore.setItemAsync(key, value);
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (error) {
      console.warn(`[secureStorage] Failed to set item for key "${key}":`, error);
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        return await SecureStore.getItemAsync(key);
      } else if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    } catch (error) {
      console.warn(`[secureStorage] Failed to get item for key "${key}":`, error);
      return null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        await SecureStore.deleteItemAsync(key);
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.warn(`[secureStorage] Failed to remove item for key "${key}":`, error);
    }
  },

  // Token-specific helper methods
  async getAccessToken(): Promise<string | null> {
    return this.getItem(ACCESS_TOKEN_KEY);
  },

  async setAccessToken(token: string): Promise<void> {
    return this.setItem(ACCESS_TOKEN_KEY, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return this.getItem(REFRESH_TOKEN_KEY);
  },

  async setRefreshToken(token: string): Promise<void> {
    return this.setItem(REFRESH_TOKEN_KEY, token);
  },

  async setTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await this.setAccessToken(accessToken);
    if (refreshToken) {
      await this.setRefreshToken(refreshToken);
    }
  },

  async clearTokens(): Promise<void> {
    await this.removeItem(ACCESS_TOKEN_KEY);
    await this.removeItem(REFRESH_TOKEN_KEY);
  },

  async setUserData<T>(userData: T): Promise<void> {
    await this.setItem(USER_KEY, JSON.stringify(userData));
  },

  async getUserData<T>(): Promise<T | null> {
    const raw = await this.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async clearAll(): Promise<void> {
    await this.clearTokens();
    await this.removeItem(USER_KEY);
  },

  // Offline / Local Bookmarks Helpers
  async getLocalBookmarks<T>(): Promise<T[]> {
    const raw = await this.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  },

  async saveLocalBookmark<T extends { id: string }>(dataset: T): Promise<void> {
    const current = await this.getLocalBookmarks<T>();
    const exists = current.some((d) => d.id === dataset.id);
    if (!exists) {
      const updated = [dataset, ...current];
      await this.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
    }
  },

  async removeLocalBookmark(datasetId: string): Promise<void> {
    const current = await this.getLocalBookmarks<{ id: string }>();
    const updated = current.filter((d) => d.id !== datasetId);
    await this.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  },
};
