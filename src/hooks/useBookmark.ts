import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { secureStorage } from '@/utils/secure-storage';
import { Dataset } from '@/types';
import { Alert, Platform } from 'react-native';

export function useBookmark(
  datasetId: string,
  initialHasBookmarked = false,
  initialCount = 0,
  dataset?: Dataset
) {
  const queryClient = useQueryClient();
  const [hasBookmarked, setHasBookmarked] = useState(initialHasBookmarked);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // Keep hook state synced when async dataset data finishes loading
  const [prevProps, setPrevProps] = useState({
    datasetId,
    initialHasBookmarked,
    initialCount,
  });
  if (
    prevProps.datasetId !== datasetId ||
    prevProps.initialHasBookmarked !== initialHasBookmarked ||
    prevProps.initialCount !== initialCount
  ) {
    setPrevProps({ datasetId, initialHasBookmarked, initialCount });
    setHasBookmarked(initialHasBookmarked);
    setCount(initialCount);
  }

  const toggleBookmark = async () => {
    if (!isAuthenticated) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Sign In Required\n\nPlease sign in to bookmark datasets.');
      } else {
        Alert.alert('Sign In Required', 'Please sign in to bookmark datasets.');
      }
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
        await secureStorage.saveLocalBookmark({ ...dataset, hasBookmarked: true });
      } else {
        await secureStorage.removeLocalBookmark(datasetId);
      }
    }

    try {
      const res = await datasetsApi.toggleBookmark(datasetId);
      setHasBookmarked(res.bookmarked);
      if (!res.bookmarked) {
        await secureStorage.removeLocalBookmark(datasetId);
      }

      // Immediately refresh Bookmarks tab and detail/feed caches
      queryClient.invalidateQueries({ queryKey: ['bookmarkedDatasets'] });
      queryClient.invalidateQueries({ queryKey: ['datasetDetail'] });
      queryClient.invalidateQueries({ queryKey: ['datasetsFeedHome'] });
      queryClient.invalidateQueries({ queryKey: ['searchDatasets'] });
    } catch {
      setHasBookmarked(previousState);
      setCount(previousCount);
      if (dataset) {
        if (previousState) {
          await secureStorage.saveLocalBookmark({ ...dataset, hasBookmarked: true });
        } else {
          await secureStorage.removeLocalBookmark(datasetId);
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } finally {
      setIsLoading(false);
    }
  };

  return { hasBookmarked, count, toggleBookmark, isLoading };
}
