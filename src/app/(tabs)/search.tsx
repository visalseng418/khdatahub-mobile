import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  RefreshControl,
  Keyboard,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  Search as SearchIcon,
  X,
  SlidersHorizontal,
  FileText,
  Plus,
  Check,
} from 'lucide-react-native';
import { datasetsApi } from '@/api/datasets.api';
import { CATEGORIES } from '@/constants/categories';
import { DatasetCard } from '@/components/dataset/DatasetCard';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuthStore } from '@/store/auth.store';

type SortOption = 'relevance' | 'recent' | 'popular';

const FORMAT_OPTIONS: { id: string; label: string }[] = [
  { id: '', label: 'All Formats' },
  { id: 'csv', label: 'CSV' },
  { id: 'json', label: 'JSON' },
  { id: 'xlsx', label: 'XLSX' },
  { id: 'parquet', label: 'Parquet' },
  { id: 'zip', label: 'ZIP' },
];

export default function SearchScreen() {
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ category?: string; tags?: string; q?: string }>();
  const isDark = false;
  const { isAuthenticated } = useAuthStore();

  // State
  const [inputText, setInputText] = useState(routeParams.q || '');
  const [searchQuery, setSearchQuery] = useState(routeParams.q || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(routeParams.category || '');
  const [selectedTag, setSelectedTag] = useState<string>(routeParams.tags || '');
  const [selectedFormat, setSelectedFormat] = useState<string>('');
  const [selectedSort, setSelectedSort] = useState<SortOption>(
    routeParams.q ? 'relevance' : 'recent'
  );
  const [draftFormat, setDraftFormat] = useState<string>('');
  const [draftSort, setDraftSort] = useState<SortOption>(
    routeParams.q ? 'relevance' : 'recent'
  );
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const handleOpenFilterModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDraftFormat(selectedFormat);
    setDraftSort(selectedSort);
    setIsFilterModalOpen(true);
  };

  // Synchronize state during render when route parameters change
  const [prevParams, setPrevParams] = useState(routeParams);
  if (
    routeParams.category !== prevParams.category ||
    routeParams.tags !== prevParams.tags ||
    routeParams.q !== prevParams.q
  ) {
    setPrevParams(routeParams);
    if (routeParams.category !== undefined && routeParams.category !== selectedCategory) {
      setSelectedCategory(routeParams.category);
    }
    if (routeParams.tags !== undefined && routeParams.tags !== selectedTag) {
      setSelectedTag(routeParams.tags);
    }
    if (routeParams.q !== undefined && routeParams.q !== searchQuery) {
      setInputText(routeParams.q);
      setSearchQuery(routeParams.q);
      setSelectedSort('relevance');
    }
  }

  // Debounce search input (200ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(inputText.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [inputText]);

  const colors = {
    bg: isDark ? '#0B0F19' : '#FFFFFF',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#0F172A',
    inputBg: isDark ? '#1E293B' : '#FFFFFF',
    popoverBg: isDark ? '#1E293B' : '#FFFFFF',
    tagPillBg: isDark ? '#1E293B' : '#FFFFFF',
    tagPillBorder: isDark ? '#334155' : '#E2E8F0',
    activePillBg: isDark ? '#F8FAFC' : '#0F172A',
    activePillText: isDark ? '#0F172A' : '#FFFFFF',
    inactivePillBg: isDark ? '#1E293B' : '#FFFFFF',
    inactivePillBorder: isDark ? '#334155' : '#E2E8F0',
  };

  // 1. Fetch autocomplete suggestions from backend Trie
  const { data: suggestions } = useQuery({
    queryKey: ['suggestions', inputText],
    queryFn: () => datasetsApi.getSuggestions(inputText),
    enabled: inputText.trim().length >= 1 && isInputFocused,
  });

  // 2. Fetch popular tags for quick recommendation pills
  const { data: popularTags } = useQuery({
    queryKey: ['popularTags'],
    queryFn: () => datasetsApi.getPopularTags(),
  });

  // 3. Infinite Query for Live Search & Filtered Results
  const {
    data: searchPages,
    isLoading: isSearchLoading,
    isRefetching,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [
      'searchDatasets',
      searchQuery,
      selectedCategory,
      selectedTag,
      selectedFormat,
      selectedSort,
    ],
    queryFn: ({ pageParam = 1 }) =>
      datasetsApi.getDatasets({
        page: pageParam,
        limit: 10,
        search: searchQuery || undefined,
        category: selectedCategory || undefined,
        tags: selectedTag || undefined,
        format: selectedFormat || undefined,
        sort: selectedSort,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? lastPage.pagination.page + 1 : undefined,
  });

  const allDatasets = useMemo(() => {
    return searchPages?.pages.flatMap((page) => page.data) || [];
  }, [searchPages]);

  const totalResultsCount = searchPages?.pages[0]?.pagination.total ?? allDatasets.length;

  const handleClearSearch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputText('');
    setSearchQuery('');
  };

  const handleSelectSuggestion = (suggestion: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setInputText(suggestion);
    setSearchQuery(suggestion);
    setSelectedSort('relevance');
    setIsInputFocused(false);
    Keyboard.dismiss();
  };

  const handleTagPress = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTag((prev) => (prev === tag ? '' : tag));
    setIsInputFocused(false);
    Keyboard.dismiss();
  };

  const handleCategoryToggle = (categoryId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategory(categoryId);
  };

  const handleNewDataset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isAuthenticated) {
      router.push('/(auth)/login' as any);
    } else {
      router.push('/(tabs)/upload' as any);
    }
  };

  const handleYourWork = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isAuthenticated) {
      router.push('/(auth)/login' as any);
    } else {
      router.push('/(tabs)/profile' as any);
    }
  };

  // Recently viewed datasets (from first 3 items)
  const recentlyViewed = allDatasets.slice(0, 3);

  // Popular category pills
  const categoryPills = [
    { id: '', name: 'All datasets' },
    ...CATEGORIES.slice(0, 5),
  ];

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Title & Subtitle */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>Datasets</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Browse and download open datasets about Cambodia
      </Text>

      {/* Action Buttons: + New Dataset & Your Work */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={styles.newDatasetButton}
          onPress={handleNewDataset}
          activeOpacity={0.85}>
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.newDatasetButtonText}>New Dataset</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.yourWorkButton, { borderColor: colors.border }]}
          onPress={handleYourWork}
          activeOpacity={0.85}>
          <Text style={[styles.yourWorkButtonText, { color: colors.textPrimary }]}>Your Work</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input Bar with Filters Button */}
      <View style={styles.searchBarContainer}>
        <View
          style={[
            styles.searchInputWrapper,
            {
              backgroundColor: colors.inputBg,
              borderColor: isInputFocused ? colors.primary : colors.border,
            },
          ]}>
          <SearchIcon size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Search datasets..."
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            onFocus={() => setIsInputFocused(true)}
            returnKeyType="search"
            onSubmitEditing={() => {
              setSearchQuery(inputText.trim());
              setIsInputFocused(false);
              Keyboard.dismiss();
            }}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {inputText.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearSearch}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}

          {/* Divider between input and Filters */}
          <View style={[styles.filterDivider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.filterInlineButton}
            onPress={handleOpenFilterModal}
            activeOpacity={0.75}>
            <SlidersHorizontal size={15} color={colors.textPrimary} />
            <Text style={[styles.filterInlineText, { color: colors.textPrimary }]}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* Autocomplete / Search Popover (Image 7) */}
        {isInputFocused ? (
          <View
            style={[
              styles.searchPopover,
              { backgroundColor: colors.popoverBg, borderColor: colors.border },
            ]}>
            {/* RECENTLY VIEWED */}
            {recentlyViewed.length > 0 ? (
              <View style={styles.popoverSection}>
                <Text style={[styles.popoverHeading, { color: colors.textSecondary }]}>
                  RECENTLY VIEWED
                </Text>
                {recentlyViewed.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.recentItem}
                    onPress={() => {
                      setIsInputFocused(false);
                      Keyboard.dismiss();
                      router.push({
                        pathname: '/dataset/[slug]' as any,
                        params: { slug: item.slug || item.id, id: item.id },
                      });
                    }}>
                    <FileText size={16} color={colors.textSecondary} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.recentItemTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.recentItemSnippet, { color: colors.textSecondary }]}
                        numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {/* RELATED TAGS */}
            {popularTags && popularTags.length > 0 ? (
              <View style={styles.popoverSection}>
                <Text style={[styles.popoverHeading, { color: colors.textSecondary }]}>
                  RELATED TAGS
                </Text>
                <View style={styles.tagCloud}>
                  {popularTags.slice(0, 10).map((tag) => {
                    const isSelected = selectedTag === tag;
                    return (
                      <TouchableOpacity
                        key={tag}
                        style={[
                          styles.tagPill,
                          {
                            backgroundColor: isSelected ? colors.primary : colors.tagPillBg,
                            borderColor: isSelected ? colors.primary : colors.tagPillBorder,
                          },
                        ]}
                        onPress={() => handleTagPress(tag)}>
                        <Text
                          style={[
                            styles.tagPillText,
                            { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                          ]}>
                          {tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* Suggestions list if query typed */}
            {suggestions && suggestions.length > 0 ? (
              <View style={styles.popoverSection}>
                <Text style={[styles.popoverHeading, { color: colors.textSecondary }]}>
                  SEARCH SUGGESTIONS
                </Text>
                {suggestions.slice(0, 5).map((sugg) => (
                  <TouchableOpacity
                    key={sugg}
                    style={styles.suggestionItem}
                    onPress={() => handleSelectSuggestion(sugg)}>
                    <SearchIcon size={14} color={colors.textSecondary} />
                    <Text style={[styles.suggestionItemText, { color: colors.textPrimary }]}>
                      {sugg}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Popular categories section (Image 8) */}
      <View style={styles.categoriesSection}>
        <Text style={[styles.categoriesLabel, { color: colors.textSecondary }]}>
          Popular categories
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}>
          {categoryPills.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id || 'all'}
                style={[
                  styles.categoryPillButton,
                  isSelected
                    ? [styles.categoryPillActive, { backgroundColor: colors.activePillBg }]
                    : {
                        backgroundColor: colors.inactivePillBg,
                        borderColor: colors.inactivePillBorder,
                      },
                ]}
                onPress={() => handleCategoryToggle(cat.id)}
                activeOpacity={0.8}>
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: isSelected ? colors.activePillText : colors.textPrimary },
                  ]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Results Count */}
      <View style={styles.resultsCountRow}>
        <Text style={[styles.resultsCountText, { color: colors.textSecondary }]}>
          {totalResultsCount} datasets
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={allDatasets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <DatasetCard dataset={item} />}
        ListHeaderComponent={renderHeader()}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => {
          if (isInputFocused) {
            setIsInputFocused(false);
            Keyboard.dismiss();
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              await refetch();
            }}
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
          isSearchLoading ? (
            <View style={{ paddingVertical: 12 }}>
              <Skeleton width="100%" height={150} borderRadius={16} style={{ marginBottom: 14 }} />
              <Skeleton width="100%" height={150} borderRadius={16} />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No datasets match your search
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {'Try adjusting keywords, clear tags, or select "All datasets".'}
              </Text>
            </View>
          )
        }
      />

      {/* Filter Bottom Sheet Modal */}
      <Modal
        visible={isFilterModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFilterModalOpen(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsFilterModalOpen(false)}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}
            onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Filter Datasets</Text>
              <TouchableOpacity onPress={() => setIsFilterModalOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Sort Order */}
            <Text style={[styles.filterGroupTitle, { color: colors.textPrimary }]}>Sort By</Text>
            <View style={styles.sortOptionsRow}>
              {(['recent', 'popular', 'relevance'] as SortOption[]).map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.filterChip,
                    draftSort === opt
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                  onPress={() => setDraftSort(opt)}>
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: draftSort === opt ? '#FFFFFF' : colors.textPrimary },
                    ]}>
                    {opt === 'recent' ? 'Recent' : opt === 'popular' ? 'Most Downloaded' : 'Relevance'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Format Filter */}
            <Text style={[styles.filterGroupTitle, { color: colors.textPrimary }]}>File Format</Text>
            <View style={styles.formatsGrid}>
              {FORMAT_OPTIONS.map((fmt) => (
                <TouchableOpacity
                  key={fmt.id}
                  style={[
                    styles.filterChip,
                    draftFormat === fmt.id
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: colors.cardBg, borderColor: colors.border },
                  ]}
                  onPress={() => setDraftFormat(fmt.id)}>
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: draftFormat === fmt.id ? '#FFFFFF' : colors.textPrimary },
                    ]}>
                    {fmt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Apply & Reset Buttons */}
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={[styles.resetButton, { borderColor: colors.border }]}
                onPress={() => {
                  setDraftFormat('');
                  setDraftSort('recent');
                  setSelectedFormat('');
                  setSelectedSort('recent');
                  setSelectedTag('');
                  setSelectedCategory('');
                  setIsFilterModalOpen(false);
                }}>
                <Text style={[styles.resetButtonText, { color: colors.textPrimary }]}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyButton}
                onPress={() => {
                  setSelectedFormat(draftFormat);
                  setSelectedSort(draftSort);
                  setIsFilterModalOpen(false);
                }}>
                <Check size={16} color="#FFFFFF" />
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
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
    paddingTop: 12,
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  newDatasetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  newDatasetButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  yourWorkButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  yourWorkButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  searchBarContainer: {
    position: 'relative',
    zIndex: 10,
    marginBottom: 18,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  filterDivider: {
    width: 1,
    height: 20,
  },
  filterInlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  filterInlineText: {
    fontSize: 13,
    fontWeight: '600',
  },
  searchPopover: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 20,
    gap: 16,
  },
  popoverSection: {
    gap: 8,
  },
  popoverHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  recentItemTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  recentItemSnippet: {
    fontSize: 11,
    marginTop: 1,
  },
  tagCloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '500',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  suggestionItemText: {
    fontSize: 13,
    fontWeight: '500',
  },
  categoriesSection: {
    marginBottom: 16,
    gap: 8,
  },
  categoriesLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  categoriesScroll: {
    gap: 8,
  },
  categoryPillButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryPillActive: {
    borderWidth: 0,
  },
  categoryPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  resultsCountRow: {
    marginBottom: 8,
  },
  resultsCountText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderTopWidth: 1,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  filterGroupTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  sortOptionsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  formatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  applyButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    paddingVertical: 12,
    borderRadius: 10,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
