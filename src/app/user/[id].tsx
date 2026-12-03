import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  Database,
  Calendar,
  ChevronDown,
  Check,
  AlertCircle,
} from 'lucide-react-native';
import { authApi } from '@/api/auth.api';
import { DatasetCard } from '@/components/dataset/DatasetCard';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuthStore } from '@/store/auth.store';

type SortOption = 'recent' | 'downloads' | 'upvotes';

const SORT_LABELS: Record<SortOption, string> = {
  recent: 'Recently Created',
  downloads: 'Most downloaded',
  upvotes: 'Most upvoted',
};

export default function ContributorProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isDark = false;
  const { user: currentUser, isAuthenticated } = useAuthStore();

  const [selectedSort, setSelectedSort] = useState<SortOption>('recent');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);

  const colors = {
    bg: isDark ? '#0B0F19' : '#FFFFFF',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#0F172A',
    dropdownBg: isDark ? '#1E293B' : '#FFFFFF',
    dropdownHover: isDark ? '#334155' : '#F8FAFC',
  };

  const {
    data: profileData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['userProfile', id],
    queryFn: () => authApi.getUserProfile(id as string),
    enabled: Boolean(id),
  });

  const profileUser = profileData?.user;

  // Sort datasets based on selected sort option
  const sortedDatasets = useMemo(() => {
    const list = [...(profileData?.datasets?.data || [])];
    if (selectedSort === 'downloads') {
      return list.sort((a, b) => (b.downloadsCount || 0) - (a.downloadsCount || 0));
    }
    if (selectedSort === 'upvotes') {
      return list.sort((a, b) => (b.upvotesCount || 0) - (a.upvotesCount || 0));
    }
    // Default 'recent'
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [profileData?.datasets?.data, selectedSort]);

  const memberSinceStr = profileUser?.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'June 2026';

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
  };

  const handleSelectSort = (sort: SortOption) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSort(sort);
    setIsSortDropdownOpen(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.appBar}>
          <View style={styles.brandRow}>
            <Database size={22} color={colors.textPrimary} />
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KH DataHub</Text>
          </View>
        </View>
        <View style={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', gap: 16, marginBottom: 24 }}>
            <Skeleton width={80} height={80} borderRadius={40} />
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton width="60%" height={24} borderRadius={8} />
              <Skeleton width="80%" height={16} borderRadius={6} />
              <Skeleton width="50%" height={14} borderRadius={6} />
            </View>
          </View>
          <Skeleton width="100%" height={140} borderRadius={16} style={{ marginBottom: 14 }} />
          <Skeleton width="100%" height={140} borderRadius={16} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !profileUser) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.appBar}>
          <TouchableOpacity
            style={styles.brandRow}
            onPress={() => router.push('/(tabs)' as any)}>
            <Database size={22} color={colors.textPrimary} />
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KH DataHub</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <AlertCircle size={44} color="#EF4444" style={{ marginBottom: 12 }} />
          <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>
            Contributor Not Found
          </Text>
          <Text style={[styles.errorSubtitle, { color: colors.textSecondary }]}>
            The user profile could not be retrieved.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Top App Bar (Image 5 & 6) */}
      <View style={styles.appBar}>
        <TouchableOpacity
          style={styles.brandRow}
          onPress={() => router.push('/(tabs)' as any)}
          activeOpacity={0.8}>
          <Database size={22} color={colors.textPrimary} />
          <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KH DataHub</Text>
        </TouchableOpacity>

        {isAuthenticated && currentUser ? (
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile' as any)}>
            {currentUser.avatarUrl ? (
              <Image source={{ uri: currentUser.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: '#0F172A' }]}>
                <Text style={styles.avatarText}>{(currentUser.name || 'U')[0].toUpperCase()}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.push('/(auth)/login' as any)}>
            <Text style={styles.signInButtonText}>Sign in</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Contributor Profile Header (Image 5) */}
      <View style={styles.profileHeader}>
        {profileUser.avatarUrl ? (
          <Image source={{ uri: profileUser.avatarUrl }} style={styles.largeAvatar} />
        ) : (
          <View style={[styles.largeAvatarFallback, { backgroundColor: '#3B82F6' }]}>
            <Text style={styles.largeAvatarInitial}>
              {(profileUser.name || 'C')[0].toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.textPrimary }]} numberOfLines={1}>
            {profileUser.name}
          </Text>
          <Text style={[styles.profileBio, { color: colors.textSecondary }]} numberOfLines={2}>
            {profileUser.bio || 'Pirate sailing at the 7 Seas'}
          </Text>
          <View style={styles.memberSinceRow}>
            <Calendar size={13} color={colors.textSecondary} />
            <Text style={[styles.memberSinceText, { color: colors.textSecondary }]}>
              Member since {memberSinceStr}
            </Text>
          </View>
        </View>
      </View>

      {/* Section Header with Sort Dropdown */}
      <View style={styles.sectionHeaderRow}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Datasets by {profileUser.name}
          </Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            {sortedDatasets.length} {sortedDatasets.length === 1 ? 'public dataset' : 'public datasets'}
          </Text>
        </View>

        {/* Sort Dropdown Button */}
        <TouchableOpacity
          style={[styles.sortDropdownButton, { borderColor: colors.border }]}
          onPress={() => setIsSortDropdownOpen(true)}
          activeOpacity={0.75}>
          <Text style={[styles.sortDropdownText, { color: colors.textPrimary }]}>
            {SORT_LABELS[selectedSort]}
          </Text>
          <ChevronDown size={14} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={sortedDatasets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <DatasetCard dataset={item} />}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No datasets published yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {"This contributor hasn't published any public datasets."}
            </Text>
          </View>
        )}
      />

      {/* Sort Dropdown Modal Popover (Image 6) */}
      <Modal
        visible={isSortDropdownOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsSortDropdownOpen(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsSortDropdownOpen(false)}>
          <View
            style={[
              styles.dropdownCard,
              { backgroundColor: colors.dropdownBg, borderColor: colors.border },
            ]}>
            {(['recent', 'downloads', 'upvotes'] as SortOption[]).map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.dropdownOption,
                  selectedSort === opt && { backgroundColor: colors.dropdownHover },
                ]}
                onPress={() => handleSelectSort(opt)}>
                <Text
                  style={[
                    styles.dropdownOptionText,
                    {
                      color: selectedSort === opt ? colors.textPrimary : colors.textSecondary,
                      fontWeight: selectedSort === opt ? '700' : '500',
                    },
                  ]}>
                  {SORT_LABELS[opt]}
                </Text>
                {selectedSort === opt ? (
                  <Check size={14} color={colors.textPrimary} />
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
    marginBottom: 16,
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
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 28,
  },
  largeAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  largeAvatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeAvatarInitial: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  profileBio: {
    fontSize: 13,
    lineHeight: 18,
  },
  memberSinceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  memberSinceText: {
    fontSize: 12.5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  sortDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sortDropdownText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dropdownCard: {
    width: 200,
    borderWidth: 1,
    borderRadius: 12,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  dropdownOptionText: {
    fontSize: 13,
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  errorContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
});
