import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  useColorScheme,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  Database,
  Search,
  LogIn,
  Layers,
  Download,
  Users,
  Tag,
  TrendingUp,
  Clock,
  ThumbsUp,
  Sparkles,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { datasetsApi } from '@/api/datasets.api';
import { CATEGORIES } from '@/constants/categories';
import { DatasetCard } from '@/components/dataset/DatasetCard';
import { Skeleton } from '@/components/common/Skeleton';
import { formatNumber } from '@/utils/formatters';

type SortOption = 'recent' | 'downloads' | 'upvotes';

export default function ExploreScreen() {
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const { user, isAuthenticated } = useAuthStore();
  const [selectedSort, setSelectedSort] = useState<SortOption>('recent');

  const colors = {
    bg: isDark ? '#0B0F19' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#2563EB',
    inputBg: isDark ? '#1E293B' : '#FFFFFF',
    chipBg: isDark ? '#1E293B' : '#F1F5F9',
    chipActiveBg: '#2563EB',
    pillBorder: isDark ? '#2D3748' : '#E2E8F0',
  };

  // 1. Fetch platform statistics
  const { data: stats, isLoading: isStatsLoading } = useQuery({
    queryKey: ['platformStats'],
    queryFn: () => datasetsApi.getPlatformStats(),
  });

  // 2. Fetch popular tags
  const { data: popularTags } = useQuery({
    queryKey: ['popularTags'],
    queryFn: () => datasetsApi.getPopularTags(),
  });

  // 3. Infinite Query for Dataset Feed
  const {
    data: datasetPages,
    isLoading: isDatasetsLoading,
    isRefetching,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['datasetsFeed', selectedSort],
    queryFn: ({ pageParam = 1 }) =>
      datasetsApi.getDatasets({ page: pageParam, limit: 10, sort: selectedSort }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? lastPage.pagination.page + 1 : undefined,
  });

  const allDatasets = useMemo(() => {
    return datasetPages?.pages.flatMap((page) => page.data) || [];
  }, [datasetPages]);

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
  };

  const handleSortChange = (sort: SortOption) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSort(sort);
  };

  const handleCategoryPress = (categoryId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/(tabs)/search' as any,
      params: { category: categoryId },
    });
  };

  const handleTagPress = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/(tabs)/search' as any,
      params: { tags: tag },
    });
  };

  // Header Component for FlatList
  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Top App Bar */}
      <View style={styles.appBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Database size={22} color="#2563EB" />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KH DataHub</Text>
              <Text style={styles.flagIcon}>🇰🇭</Text>
            </View>
            <Text style={[styles.brandTagline, { color: colors.textSecondary }]}>
              Cambodia Open Data Catalog
            </Text>
          </View>
        </View>

        {isAuthenticated && user ? (
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile' as any)}
            activeOpacity={0.8}>
            {user.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarText}>{(user.name || 'U')[0].toUpperCase()}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.signInButton, { borderColor: colors.border }]}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.8}>
            <LogIn size={15} color={colors.primary} />
            <Text style={[styles.signInText, { color: colors.primary }]}>Sign In</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Platform Metrics Ribbon */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.metricsScroll}>
        {isStatsLoading ? (
          <View style={styles.statsSkeletonRow}>
            <Skeleton width={110} height={56} borderRadius={12} />
            <Skeleton width={110} height={56} borderRadius={12} />
            <Skeleton width={110} height={56} borderRadius={12} />
          </View>
        ) : (
          <>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.cardBg, borderColor: colors.pillBorder },
              ]}>
              <Layers size={16} color="#2563EB" />
              <View>
                <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
                  {formatNumber(stats?.totalDatasets ?? 184)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Datasets</Text>
              </View>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.cardBg, borderColor: colors.pillBorder },
              ]}>
              <Download size={16} color="#16A34A" />
              <View>
                <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
                  {formatNumber(stats?.totalDownloads ?? 12450)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Downloads</Text>
              </View>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.cardBg, borderColor: colors.pillBorder },
              ]}>
              <Users size={16} color="#9333EA" />
              <View>
                <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
                  {formatNumber(stats?.totalContributors ?? 46)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Contributors</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Search Callout Bar */}
      <TouchableOpacity
        style={[
          styles.searchBar,
          { backgroundColor: colors.inputBg, borderColor: colors.border },
        ]}
        onPress={() => router.push('/(tabs)/search' as any)}
        activeOpacity={0.8}>
        <Search size={18} color={colors.textSecondary} />
        <Text style={[styles.searchPlaceholder, { color: colors.textSecondary }]}>
          Search Cambodian datasets, census, economy...
        </Text>
      </TouchableOpacity>

      {/* Popular Categories Carousel */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Browse Categories</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>13 Sectors</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesScroll}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.categoryChip,
              {
                backgroundColor: isDark ? '#1E293B' : cat.bgColor,
                borderColor: isDark ? '#334155' : 'transparent',
              },
            ]}
            onPress={() => handleCategoryPress(cat.id)}
            activeOpacity={0.75}>
            <View style={[styles.categoryDot, { backgroundColor: cat.color }]} />
            <Text style={[styles.categoryChipText, { color: cat.color }]}>{cat.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Popular Cambodian Tags */}
      {popularTags && popularTags.length > 0 ? (
        <View style={styles.tagsSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagsScroll}>
            {popularTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.tagChip,
                  { backgroundColor: colors.chipBg, borderColor: colors.border },
                ]}
                onPress={() => handleTagPress(tag)}
                activeOpacity={0.75}>
                <Tag size={12} color={colors.textSecondary} />
                <Text style={[styles.tagText, { color: colors.textSecondary }]}>#{tag}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Sort Segmented Control */}
      <View style={styles.feedHeaderRow}>
        <View style={styles.feedTitleRow}>
          <Sparkles size={18} color="#2563EB" />
          <Text style={[styles.feedTitle, { color: colors.textPrimary }]}>Featured Datasets</Text>
        </View>

        <View style={[styles.sortSegment, { backgroundColor: colors.chipBg }]}>
          <TouchableOpacity
            style={[
              styles.sortOption,
              selectedSort === 'recent' && [
                styles.sortOptionActive,
                { backgroundColor: colors.cardBg },
              ],
            ]}
            onPress={() => handleSortChange('recent')}>
            <Clock
              size={12}
              color={selectedSort === 'recent' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.sortText,
                { color: selectedSort === 'recent' ? colors.primary : colors.textSecondary },
              ]}>
              Recent
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sortOption,
              selectedSort === 'downloads' && [
                styles.sortOptionActive,
                { backgroundColor: colors.cardBg },
              ],
            ]}
            onPress={() => handleSortChange('downloads')}>
            <TrendingUp
              size={12}
              color={selectedSort === 'downloads' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.sortText,
                { color: selectedSort === 'downloads' ? colors.primary : colors.textSecondary },
              ]}>
              Downloads
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sortOption,
              selectedSort === 'upvotes' && [
                styles.sortOptionActive,
                { backgroundColor: colors.cardBg },
              ],
            ]}
            onPress={() => handleSortChange('upvotes')}>
            <ThumbsUp
              size={12}
              color={selectedSort === 'upvotes' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.sortText,
                { color: selectedSort === 'upvotes' ? colors.primary : colors.textSecondary },
              ]}>
              Top
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={allDatasets}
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
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={() =>
          isFetchingNextPage ? (
            <View style={styles.footerLoader}>
              <Skeleton width="100%" height={120} borderRadius={16} />
            </View>
          ) : null
        }
        ListEmptyComponent={() =>
          isDatasetsLoading ? (
            <View style={styles.skeletonContainer}>
              <Skeleton width="100%" height={140} borderRadius={16} style={{ marginBottom: 12 }} />
              <Skeleton width="100%" height={140} borderRadius={16} style={{ marginBottom: 12 }} />
              <Skeleton width="100%" height={140} borderRadius={16} />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No datasets found
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Pull down to refresh or try adjusting the sort criteria.
              </Text>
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
    paddingTop: 8,
    marginBottom: 8,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  flagIcon: {
    fontSize: 14,
  },
  brandTagline: {
    fontSize: 11,
    fontWeight: '500',
  },
  avatarButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 36,
    height: 36,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  signInText: {
    fontSize: 13,
    fontWeight: '600',
  },
  metricsScroll: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statsSkeletonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  statNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    marginBottom: 16,
  },
  searchPlaceholder: {
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
  },
  categoriesScroll: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tagsSection: {
    marginBottom: 16,
  },
  tagsScroll: {
    flexDirection: 'row',
    gap: 6,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  feedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  sortSegment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 2,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    gap: 4,
  },
  sortOptionActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  sortText: {
    fontSize: 11,
    fontWeight: '600',
  },
  skeletonContainer: {
    marginTop: 8,
  },
  footerLoader: {
    marginTop: 12,
    marginBottom: 20,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
});
