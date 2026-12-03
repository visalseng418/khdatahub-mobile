import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  Database,
  CloudUpload,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { datasetsApi } from '@/api/datasets.api';
import { DatasetCard } from '@/components/dataset/DatasetCard';
import { Skeleton } from '@/components/common/Skeleton';
import { formatNumber } from '@/utils/formatters';

export default function ExploreScreen() {
  const router = useRouter();
  const isDark = false;
  const { user, isAuthenticated } = useAuthStore();

  const colors = {
    bg: isDark ? '#0B0F19' : '#FFFFFF',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#0F172A',
    highlightBg: isDark ? '#431407' : '#FFEDD5',
    highlightText: isDark ? '#FB923C' : '#EA580C',
    stepNumberBg: isDark ? '#F8FAFC' : '#0F172A',
    stepNumberText: isDark ? '#0F172A' : '#FFFFFF',
    footerText: isDark ? '#64748B' : '#94A3B8',
  };

  // 1. Fetch platform statistics
  const { data: stats } = useQuery({
    queryKey: ['platformStats'],
    queryFn: () => datasetsApi.getPlatformStats(),
  });

  // 2. Fetch top platform contributors
  const { data: topContributors } = useQuery({
    queryKey: ['topContributors'],
    queryFn: () => datasetsApi.getTopContributors(),
  });

  // 3. Infinite Query for Dataset Feed (Sorted by Most Downloaded to match "Most downloaded this month")
  const {
    data: datasetPages,
    isLoading: isDatasetsLoading,
    isRefetching,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['datasetsFeedHome'],
    queryFn: ({ pageParam = 1 }) =>
      datasetsApi.getDatasets({ page: pageParam, limit: 10, sort: 'popular' }),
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

  const handleBrowseDatasets = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(tabs)/search' as any);
  };

  const handleShareDataset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isAuthenticated) {
      router.push('/(auth)/login' as any);
    } else {
      router.push('/(tabs)/upload' as any);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Top App Bar */}
      <View style={styles.appBar}>
        <View style={styles.brandRow}>
          <Database size={22} color={colors.textPrimary} />
          <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KH DataHub</Text>
        </View>

        {isAuthenticated && user ? (
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile' as any)}
            activeOpacity={0.8}>
            {user.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: '#0F172A' }]}>
                <Text style={styles.avatarText}>{(user.name || 'U')[0].toUpperCase()}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.85}>
            <Text style={styles.signInButtonText}>Sign in</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.heroPretitle}>OPEN • COMMUNITY • KHMER</Text>

        <Text style={[styles.heroHeadline, { color: colors.textPrimary }]}>
          Discover and share{'\n'}
          <Text style={[styles.heroHighlight, { backgroundColor: colors.highlightBg, color: colors.highlightText }]}>
            {"Cambodia's"}
          </Text>
          {' '}data
        </Text>

        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Built a dataset on Cambodian street food prices? Scraped Khmer news articles? Collected survey data in your province? This is the place to share it — freely, with everyone.
        </Text>

        <View style={styles.heroButtonsRow}>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={handleBrowseDatasets}
            activeOpacity={0.85}>
            <Text style={styles.browseButtonText}>Browse datasets</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.howItWorksButton, { borderColor: colors.border }]}
            onPress={handleShareDataset}
            activeOpacity={0.85}>
            <Text style={[styles.howItWorksButtonText, { color: colors.textPrimary }]}>
              How it works
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3-Steps Publish Card */}
      <View style={[styles.stepsCard, { borderColor: colors.border, backgroundColor: colors.cardBg }]}>
        <View style={styles.stepsHeader}>
          <CloudUpload size={20} color={colors.textPrimary} />
          <Text style={[styles.stepsTitle, { color: colors.textPrimary }]}>
            Publish your dataset in 3 steps
          </Text>
        </View>

        <Text style={[styles.stepsSubtitle, { color: colors.textSecondary }]}>
          No approval needed. Upload once, others can download, cite, and build on your work instantly.
        </Text>

        <View style={styles.stepsList}>
          <View style={styles.stepItem}>
            <View style={[styles.stepNumberBadge, { backgroundColor: colors.stepNumberBg }]}>
              <Text style={[styles.stepNumberText, { color: colors.stepNumberText }]}>1</Text>
            </View>
            <Text style={[styles.stepDescription, { color: colors.textPrimary }]}>
              Upload your file (CSV, JSON, ZIP, XLSX, etc,.)
            </Text>
          </View>

          <View style={styles.stepItem}>
            <View style={[styles.stepNumberBadge, { backgroundColor: colors.stepNumberBg }]}>
              <Text style={[styles.stepNumberText, { color: colors.stepNumberText }]}>2</Text>
            </View>
            <Text style={[styles.stepDescription, { color: colors.textPrimary }]}>
              Add a description, tags, and a license
            </Text>
          </View>

          <View style={styles.stepItem}>
            <View style={[styles.stepNumberBadge, { backgroundColor: colors.stepNumberBg }]}>
              <Text style={[styles.stepNumberText, { color: colors.stepNumberText }]}>3</Text>
            </View>
            <Text style={[styles.stepDescription, { color: colors.textPrimary }]}>
              Publish — your dataset is live immediately
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.shareDatasetButton}
          onPress={handleShareDataset}
          activeOpacity={0.85}>
          <Text style={styles.shareDatasetButtonText}>Share a Dataset</Text>
        </TouchableOpacity>
      </View>

      {/* Stats 2x2 Grid */}
      <View style={[styles.statsDivider, { backgroundColor: colors.border }]} />
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatNumber(stats?.totalDatasets ?? 12)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Datasets</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatNumber(stats?.totalCategories ?? 13)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Categories</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>6</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>File formats</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatNumber(stats?.totalContributors ?? 2)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Contributors</Text>
        </View>
      </View>

      {/* Feed Title */}
      <View style={styles.feedHeader}>
        <Text style={[styles.feedHeading, { color: colors.textSecondary }]}>
          Most downloaded this month
        </Text>
      </View>
    </View>
  );

  const renderFooter = () => (
    <View style={styles.footerContainer}>
      {/* Top Contributors Section */}
      {topContributors && topContributors.length > 0 ? (
        <View style={styles.contributorsSection}>
          <Text style={[styles.contributorsTitle, { color: colors.textPrimary }]}>
            Top contributors
          </Text>
          <Text style={[styles.contributorsSubtitle, { color: colors.textSecondary }]}>
            {"People who've shared the most datasets"}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.contributorsScroll}>
            {topContributors.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.contributorCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(`/user/${c.id}` as any);
                }}
                activeOpacity={0.8}>
                {c.avatarUrl ? (
                  <Image source={{ uri: c.avatarUrl }} style={styles.contributorAvatar} />
                ) : (
                  <View style={[styles.contributorAvatarFallback, { backgroundColor: '#3B82F6' }]}>
                    <Text style={styles.contributorInitial}>
                      {(c.name || 'C')[0].toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={[styles.contributorName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {c.name}
                </Text>
                <Text style={[styles.contributorBio, { color: colors.textSecondary }]} numberOfLines={1}>
                  {c.bio || 'No Bio'}
                </Text>
                <Text style={styles.contributorDatasetCount}>
                  {c.datasetCount} {c.datasetCount === 1 ? 'dataset' : 'datasets'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Footer Branding & Links */}
      <View style={[styles.footerBottom, { borderTopColor: colors.border }]}>
        <Text style={[styles.footerBrand, { color: colors.textPrimary }]}>KH DataHub</Text>
        <Text style={[styles.footerCopyright, { color: colors.footerText }]}>
          © 2026 KH DataHub. All rights reserved.
        </Text>

        <View style={styles.footerLinksRow}>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Privacy Policy</Text>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Terms of Service</Text>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Documentation</Text>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Support</Text>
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
        ListFooterComponent={renderFooter}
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
        ListEmptyComponent={() =>
          isDatasetsLoading ? (
            <View style={styles.skeletonContainer}>
              <Skeleton width="100%" height={150} borderRadius={16} style={{ marginBottom: 14 }} />
              <Skeleton width="100%" height={150} borderRadius={16} style={{ marginBottom: 14 }} />
              <Skeleton width="100%" height={150} borderRadius={16} />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No datasets found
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
    paddingBottom: 40,
  },
  headerContainer: {
    paddingTop: 8,
    marginBottom: 8,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  signInButton: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  avatarButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 34,
    height: 34,
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroSection: {
    marginBottom: 24,
  },
  heroPretitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#64748B',
    marginBottom: 10,
  },
  heroHeadline: {
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.8,
    marginBottom: 14,
  },
  heroHighlight: {
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  heroSubtitle: {
    fontSize: 14.5,
    lineHeight: 22,
    marginBottom: 20,
  },
  heroButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  browseButton: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
  howItWorksButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  howItWorksButtonText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  stepsCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    marginBottom: 28,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  stepsSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  stepsList: {
    gap: 12,
    marginBottom: 20,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 11,
    fontWeight: '700',
  },
  stepDescription: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  shareDatasetButton: {
    backgroundColor: '#0F172A',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareDatasetButtonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
  statsDivider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 32,
  },
  statBox: {
    width: '50%',
    alignItems: 'center',
    paddingVertical: 14,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  feedHeader: {
    marginBottom: 12,
  },
  feedHeading: {
    fontSize: 13,
    fontWeight: '600',
  },
  contributorsSection: {
    marginTop: 24,
    marginBottom: 32,
  },
  contributorsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  contributorsSubtitle: {
    fontSize: 13,
    marginBottom: 16,
  },
  contributorsScroll: {
    gap: 12,
  },
  contributorCard: {
    width: 160,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  contributorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 10,
  },
  contributorAvatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  contributorInitial: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  contributorName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
    textAlign: 'center',
  },
  contributorBio: {
    fontSize: 12,
    marginBottom: 10,
    textAlign: 'center',
  },
  contributorDatasetCount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EA580C',
  },
  footerContainer: {
    marginTop: 10,
  },
  footerBottom: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 24,
    paddingBottom: 24,
    gap: 10,
  },
  footerBrand: {
    fontSize: 14,
    fontWeight: '700',
  },
  footerCopyright: {
    fontSize: 12,
  },
  footerLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 6,
  },
  footerLink: {
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  skeletonContainer: {
    paddingVertical: 12,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
});
