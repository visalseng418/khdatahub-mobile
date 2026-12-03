import axios, { create, type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { secureStorage } from '@/utils/secure-storage';

const getBaseUrl = (): string => {
  const envUrl =
    process.env.EXPO_PUBLIC_BACKEND_ENDPOINT ||
    process.env.BACKEND_ENDPOINT ||
    process.env.EXPO_PUBLIC_API_URL;

  let base = envUrl;

  const isLocalOrPrivate =
    !base ||
    base.includes('localhost') ||
    base.includes('127.0.0.1') ||
    /https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(base);

  // On physical device or emulator, localhost or a stale LAN IP in .env fails.
  // Resolve host Mac's current LAN IP from Metro's hostUri dynamically.
  if (isLocalOrPrivate) {
    const hostUri = Constants.expoConfig?.hostUri;
    const metroHost = hostUri ? hostUri.split(':')[0] : null;

    if (metroHost && metroHost !== 'localhost' && metroHost !== '127.0.0.1') {
      base = `http://${metroHost}:5000`;
    } else if (Platform.OS === 'android' && (!base || base.includes('localhost') || base.includes('127.0.0.1'))) {
      base = 'http://10.0.2.2:5000';
    } else {
      base = base || 'http://localhost:5000';
    }
  }

  const cleaned = (base || 'http://localhost:5000').replace(/\/+$/, '');
  const finalUrl = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  console.log('[API] Target endpoint:', finalUrl);
  return finalUrl;
};

export const API_BASE_URL = getBaseUrl();

export const api = create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: Platform.OS === 'web',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: {
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}[] = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request Interceptor: Attach Bearer Token & bypass browser HTTP cache on Web GET requests
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await secureStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (Platform.OS === 'web' && config.method?.toLowerCase() === 'get') {
      config.params = { ...(config.params || {}), _t: Date.now() };
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Silent Token Refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If error is 401 and request hasn't been retried yet
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // Don't loop refresh requests if refresh itself 401s
      if (originalRequest.url?.includes('/auth/refresh') || originalRequest.url?.includes('/auth/login')) {
        await secureStorage.clearAll();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers && token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefreshToken = await secureStorage.getRefreshToken();
        if (!storedRefreshToken) {
          throw new Error('No refresh token available');
        }

        // Backend accepts { refreshToken: string } in JSON body (or HttpOnly cookie on web)
        const response = await axios.post<{ accessToken: string; refreshToken?: string }>(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken: storedRefreshToken },
          {
            headers: { 'Content-Type': 'application/json' },
            withCredentials: Platform.OS === 'web',
          }
        );

        const { accessToken, refreshToken: newRefreshToken } = response.data;
        await secureStorage.setAccessToken(accessToken);
        if (newRefreshToken) {
          await secureStorage.setRefreshToken(newRefreshToken);
        }

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }

        processQueue(null, accessToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as Error, null);
        await secureStorage.clearAll();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
