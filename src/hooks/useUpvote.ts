import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { Alert } from 'react-native';

export function useUpvote(
  datasetId: string,
  initialHasUpvoted = false,
  initialCount = 0
) {
  const [hasUpvoted, setHasUpvoted] = useState(initialHasUpvoted);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const toggleUpvote = async () => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'Please sign in to upvote datasets.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Optimistic state update
    const previousState = hasUpvoted;
    const previousCount = count;
    const nextState = !previousState;
    const nextCount = previousState ? count - 1 : count + 1;

    setHasUpvoted(nextState);
    setCount(nextCount);
    setIsLoading(true);

    try {
      const res = await datasetsApi.toggleUpvote(datasetId);
      setHasUpvoted(res.upvoted);
      setCount(res.count);
    } catch {
      // Revert on error
      setHasUpvoted(previousState);
      setCount(previousCount);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } finally {
      setIsLoading(false);
    }
  };

  return { hasUpvoted, count, toggleUpvote, isLoading };
}
