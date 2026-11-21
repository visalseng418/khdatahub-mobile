import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { Alert } from 'react-native';

export function useBookmark(
  datasetId: string,
  initialHasBookmarked = false,
  initialCount = 0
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
    const nextCount = previousState ? count - 1 : count + 1;

    setHasBookmarked(nextState);
    setCount(nextCount);
    setIsLoading(true);

    try {
      const res = await datasetsApi.toggleBookmark(datasetId);
      setHasBookmarked(res.bookmarked);
    } catch {
      setHasBookmarked(previousState);
      setCount(previousCount);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } finally {
      setIsLoading(false);
    }
  };

  return { hasBookmarked, count, toggleBookmark, isLoading };
}
