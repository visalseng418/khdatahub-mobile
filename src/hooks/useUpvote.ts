import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { Alert, Platform } from 'react-native';

export function useUpvote(
  datasetId: string,
  initialHasUpvoted = false,
  initialCount = 0
) {
  const queryClient = useQueryClient();
  const [hasUpvoted, setHasUpvoted] = useState(initialHasUpvoted);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // Keep hook state synced when async dataset data finishes loading
  const [prevProps, setPrevProps] = useState({
    datasetId,
    initialHasUpvoted,
    initialCount,
  });
  if (
    prevProps.datasetId !== datasetId ||
    prevProps.initialHasUpvoted !== initialHasUpvoted ||
    prevProps.initialCount !== initialCount
  ) {
    setPrevProps({ datasetId, initialHasUpvoted, initialCount });
    setHasUpvoted(initialHasUpvoted);
    setCount(initialCount);
  }

  const toggleUpvote = async () => {
    if (!isAuthenticated) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Sign In Required\n\nPlease sign in to upvote datasets.');
      } else {
        Alert.alert('Sign In Required', 'Please sign in to upvote datasets.');
      }
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Optimistic state update
    const previousState = hasUpvoted;
    const previousCount = count;
    const nextState = !previousState;
    const nextCount = previousState ? Math.max(0, count - 1) : count + 1;

    setHasUpvoted(nextState);
    setCount(nextCount);
    setIsLoading(true);

    try {
      const res = await datasetsApi.toggleUpvote(datasetId);
      setHasUpvoted(res.upvoted);
      setCount(res.count);

      queryClient.invalidateQueries({ queryKey: ['datasetDetail'] });
      queryClient.invalidateQueries({ queryKey: ['datasetsFeedHome'] });
      queryClient.invalidateQueries({ queryKey: ['searchDatasets'] });
      queryClient.invalidateQueries({ queryKey: ['bookmarkedDatasets'] });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['myDatasets'] });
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
