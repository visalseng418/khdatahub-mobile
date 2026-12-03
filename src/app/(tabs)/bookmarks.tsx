import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  Bookmark,
  LogIn,
  Database,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react-native';
import { datasetsApi } from '@/api/datasets.api';
import { useAuthStore } from '@/store/auth.store';
import { secureStorage } from '@/utils/secure-storage';
import { DatasetCard } from '@/components/dataset/DatasetCard';
import { Skeleton } from '@/components/common/Skeleton';
import { Dataset } from '@/types';

export default function BookmarksScreen() {
  const router = useRouter();
  const isDark = false;
  const { isAuthenticated } = useAuthStore();

  const colors = {
    bg: isDark ? '#0B0F19' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#2563EB',
    bannerBg: isDark ? '#1E293B' : '#EFF6FF',
    bannerBorder: isDark ? '#334155' : '#BFDBFE',
    accent: '#F59E0B',
  };

  // Fetch bookmarked datasets from both backend and local offline cache
  const {
    data: bookmarks,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<Dataset[]>({
    queryKey: ['bookmarkedDatasets', isAuthenticated],
    queryFn: async () => {
      const localItems = await secureStorage.getLocalBookmarks<Dataset>();

      if (isAuthenticated) {
        try {
          const res = await datasetsApi.getMyBookmarks({ limit: 50 });
          const serverItems = res.data || [];

          // Merge server items and local offline items, deduplicating by ID
          const map = new Map<string, Dataset>();
          serverItems.forEach((item) => map.set(item.id, { ...item, hasBookmarked: true }));
          localItems.forEach((item) => {
            if (!map.has(item.id)) {
              map.set(item.id, { ...item, hasBookmarked: true });
            }
          });
          return Array.from(map.values());
        } catch {
          return localItems;
        }
      }

      return localItems;
    },
  });

  const datasetList = useMemo(() => bookmarks || [], [bookmarks]);

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.titleRow}>
        <View style={styles.titleLeft}>
          <View style={[styles.iconBadge, { backgroundColor: isDark ? '#374151' : '#FEF3C7' }]}>
            <Bookmark size={20} color={colors.accent} fill={colors.accent} />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Saved Datasets</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {datasetList.length} bookmarked for offline review
            </Text>
          </View>
        </View>
      </View>

      {/* Guest / Demo Notice Banner */}
      {!isAuthenticated ? (
        <View
          style={[
            styles.authBanner,
            { backgroundColor: colors.bannerBg, borderColor: colors.bannerBorder },
          ]}>
          <View style={styles.bannerContent}>
            <ShieldCheck size={18} color={colors.primary} />
            <Text style={[styles.bannerText, { color: colors.textPrimary }]}>
              Sign in to automatically sync your bookmarks across all your devices.
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.bannerSignInBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.8}>
            <LogIn size={13} color="#FFFFFF" />
            <Text style={styles.bannerSignInText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={datasetList}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <DatasetCard dataset={item} />}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={() =>
          isLoading ? (
            <View style={styles.skeletonContainer}>
              <Skeleton width="100%" height={140} borderRadius={16} style={{ marginBottom: 12 }} />
              <Skeleton width="100%" height={140} borderRadius={16} style={{ marginBottom: 12 }} />
            </View>
          ) : (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}>
              <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? '#374151' : '#FEF3C7' }]}>
                <Bookmark size={36} color={colors.accent} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No saved datasets yet
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Explore Cambodian datasets and tap the bookmark icon on any card to save it for quick reference.
              </Text>

              <TouchableOpacity
                style={[styles.exploreBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/(tabs)/' as any)}
                activeOpacity={0.8}>
                <Database size={16} color="#FFFFFF" />
                <Text style={styles.exploreBtnText}>Browse Open Data</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  headerContainer: {
    paddingTop: 12,
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  authBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    marginBottom: 4,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  bannerSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  bannerSignInText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  skeletonContainer: {
    marginTop: 8,
  },
  emptyContainer: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
