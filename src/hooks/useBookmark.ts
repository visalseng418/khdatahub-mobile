import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { secureStorage } from '@/utils/secure-storage';
import { Dataset } from '@/types';
import { Alert } from 'react-native';

export function useBookmark(
  datasetId: string,
  initialHasBookmarked = false,
  initialCount = 0,
  dataset?: Dataset
) {
  const [hasBookmarked, setHasBookmarked] = useState(initialHasBookmarked);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const toggleBookmark = async () => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'Please sign in to bookmark datasets.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const previousState = hasBookmarked;
    const previousCount = count;
    const nextState = !previousState;
    const nextCount = previousState ? Math.max(0, count - 1) : count + 1;

    setHasBookmarked(nextState);
    setCount(nextCount);
    setIsLoading(true);

    // Optimistic local cache update
    if (dataset) {
      if (nextState) {
        secureStorage.saveLocalBookmark({ ...dataset, hasBookmarked: true });
      } else {
        secureStorage.removeLocalBookmark(datasetId);
      }
    }

    try {
      const res = await datasetsApi.toggleBookmark(datasetId);
      setHasBookmarked(res.bookmarked);
      if (!res.bookmarked) {
        secureStorage.removeLocalBookmark(datasetId);
      }
    } catch {
      setHasBookmarked(previousState);
      setCount(previousCount);
      if (dataset) {
        if (previousState) {
          secureStorage.saveLocalBookmark({ ...dataset, hasBookmarked: true });
        } else {
          secureStorage.removeLocalBookmark(datasetId);
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } finally {
      setIsLoading(false);
    }
  };

  return { hasBookmarked, count, toggleBookmark, isLoading };
}
