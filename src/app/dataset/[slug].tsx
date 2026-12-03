import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Download,
  ThumbsUp,
  Bookmark,
  Share2,
  Calendar,
  ChevronRight,
  Maximize2,
  HardDrive,
  Database,
  Columns as ColumnsIcon,
  FileCode,
  ArrowRight,
  Eye,
  FileSpreadsheet,
} from 'lucide-react-native';
import { datasetsApi } from '@/api/datasets.api';
import { CATEGORY_MAP } from '@/constants/categories';
import { FORMAT_MAP } from '@/constants/formats';
import { formatFileSize, formatNumber, stripHtml } from '@/utils/formatters';
import { useUpvote } from '@/hooks/useUpvote';
import { useBookmark } from '@/hooks/useBookmark';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuthStore } from '@/store/auth.store';

export default function DatasetDetailScreen() {
  const router = useRouter();
  const { slug, id } = useLocalSearchParams<{ slug: string; id?: string }>();
  const isDark = false;
  const { user, isAuthenticated } = useAuthStore();

  const [previewTab, setPreviewTab] = useState<'compact' | 'column'>('compact');
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedZipEntry, setSelectedZipEntry] = useState<string | null>(null);

  const colors = {
    bg: isDark ? '#0B0F19' : '#FFFFFF',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#0F172A',
    tableHeaderBg: isDark ? '#1E293B' : '#FAFAFA',
    tableBorder: isDark ? '#334155' : '#E2E8F0',
    tagBg: isDark ? '#1E293B' : '#FFFFFF',
    tagBorder: isDark ? '#334155' : '#E2E8F0',
    cellText: isDark ? '#E2E8F0' : '#1E293B',
  };

  // 1. Fetch full dataset details with preview & metadata
  const {
    data: dataset,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['datasetDetail', slug || id],
    queryFn: () => datasetsApi.getDatasetBySlug((slug || id) as string),
    enabled: Boolean(slug || id),
  });

  const isZip = (dataset?.format || '').toLowerCase() === 'zip';

  // 2. Fetch ZIP entries if dataset is a ZIP archive
  const { data: zipEntries } = useQuery({
    queryKey: ['zipEntries', dataset?.id],
    queryFn: () => datasetsApi.getZipEntries(dataset!.id),
    enabled: Boolean(dataset?.id && isZip),
  });

  // 3. Fetch tabular preview for selected ZIP file entry
  const { data: zipPreview, isLoading: isZipPreviewLoading } = useQuery({
    queryKey: ['zipPreview', dataset?.id, selectedZipEntry],
    queryFn: () => datasetsApi.getZipEntryPreview(dataset!.id, selectedZipEntry!),
    enabled: Boolean(dataset?.id && isZip && selectedZipEntry),
  });

  // 4. Fetch dataset version history
  const { data: versions } = useQuery({
    queryKey: ['datasetVersions', dataset?.id],
    queryFn: () => datasetsApi.getDatasetVersions(dataset!.id),
    enabled: Boolean(dataset?.id),
  });

  // Upvote and Bookmark hooks
  const { hasUpvoted, count: upvoteCount, toggleUpvote } = useUpvote(
    dataset?.id || '',
    dataset?.hasUpvoted,
    dataset?.upvotesCount
  );

  const { hasBookmarked, toggleBookmark } = useBookmark(
    dataset?.id || '',
    dataset?.hasBookmarked,
    dataset?.bookmarksCount,
    dataset
  );

  // Handle Cloudflare R2 Presigned Download
  const handleDownload = async () => {
    if (!dataset) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsDownloading(true);

      const downloadData = await datasetsApi.getDatasetDownloadUrl(dataset.id);
      if (downloadData?.url) {
        const supported = await Linking.canOpenURL(downloadData.url);
        if (supported) {
          await Linking.openURL(downloadData.url);
        } else {
          await WebBrowser.openBrowserAsync(downloadData.url);
        }
      }
    } catch (err) {
      console.warn('Download error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Handle Share
  const handleShare = async () => {
    if (!dataset) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Share.share({
        title: dataset.title,
        message: `${dataset.title} — KH DataHub Open Data Catalog\nhttps://khdatahub.org/dataset/${dataset.slug}`,
      });
    } catch {
      // Ignored
    }
  };

  const handleAuthorPress = () => {
    const authorId = dataset?.author?.id || dataset?.authorId;
    if (authorId) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(`/user/${authorId}` as any);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.appBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButtonRow}>
            <ArrowLeft size={18} color={colors.textPrimary} />
            <Text style={[styles.backButtonText, { color: colors.textPrimary }]}>Datasets</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <Skeleton width="40%" height={24} borderRadius={8} style={{ marginBottom: 12 }} />
          <Skeleton width="90%" height={32} borderRadius={8} style={{ marginBottom: 8 }} />
          <Skeleton width="70%" height={20} borderRadius={8} style={{ marginBottom: 20 }} />
          <Skeleton width="100%" height={50} borderRadius={12} style={{ marginBottom: 24 }} />
          <Skeleton width="100%" height={220} borderRadius={16} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !dataset) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.appBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButtonRow}>
            <ArrowLeft size={18} color={colors.textPrimary} />
            <Text style={[styles.backButtonText, { color: colors.textPrimary }]}>Datasets</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>Dataset Not Found</Text>
          <Text style={[styles.errorSubtitle, { color: colors.textSecondary }]}>
            The dataset you requested could not be retrieved. It may have been archived or removed.
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Retry Loading</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const categoryInfo = CATEGORY_MAP[dataset.category] || {
    name: dataset.category ? dataset.category.charAt(0).toUpperCase() + dataset.category.slice(1) : 'Economics',
    color: '#1D4ED8',
    bgColor: '#DBEAFE',
  };

  const formatKey = (dataset.format || 'csv').toLowerCase() as keyof typeof FORMAT_MAP;
  const formatInfo = FORMAT_MAP[formatKey] || {
    label: (dataset.format || 'CSV').toUpperCase(),
    badgeColor: '#475569',
    badgeBg: '#F1F5F9',
  };

  const preview = dataset.preview;
  const activeHeaders = isZip && selectedZipEntry && zipPreview?.headers
    ? zipPreview.headers
    : preview?.headers || [];
  const activeRows = isZip && selectedZipEntry && zipPreview?.rows
    ? zipPreview.rows
    : preview?.rows || [];

  const createdDateStr = new Date(dataset.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top App Bar (Back to Datasets & Sign in / Actions) */}
      <View style={styles.appBar}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButtonRow}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={[styles.backButtonText, { color: colors.textSecondary }]}>Datasets</Text>
        </TouchableOpacity>

        <View style={styles.appBarRight}>
          <TouchableOpacity
            onPress={handleShare}
            style={styles.iconNavButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Share2 size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          {isAuthenticated && user ? (
            <TouchableOpacity
              style={styles.avatarButton}
              onPress={() => router.push('/(tabs)/profile' as any)}>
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
              onPress={() => router.push('/(auth)/login' as any)}>
              <Text style={styles.signInButtonText}>Sign in</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Category & Format Badges Row (Image 3) */}
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.categoryPill,
              { backgroundColor: isDark ? '#1E293B' : categoryInfo.bgColor },
            ]}>
            <Text style={[styles.categoryText, { color: categoryInfo.color }]}>
              {categoryInfo.name}
            </Text>
          </View>

          <View
            style={[
              styles.formatPill,
              { backgroundColor: isDark ? '#334155' : formatInfo.badgeBg },
            ]}>
            <Text style={[styles.formatText, { color: formatInfo.badgeColor }]}>
              {formatInfo.label}
            </Text>
          </View>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.textPrimary }]} selectable>
          {dataset.title}
        </Text>

        {/* Author & Info Meta Row */}
        <View style={styles.authorMetaRow}>
          <TouchableOpacity
            style={styles.authorLeftGroup}
            onPress={handleAuthorPress}
            activeOpacity={0.7}>
            {dataset.author?.avatarUrl ? (
              <Image source={{ uri: dataset.author.avatarUrl }} style={styles.authorAvatar} />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: categoryInfo.color }]}>
                <Text style={styles.avatarInitial}>
                  {(dataset.author?.name || 'V')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={[styles.authorName, { color: colors.textPrimary }]}>
              {dataset.author?.name || 'Visal Seng'}
            </Text>
          </TouchableOpacity>

          <View style={styles.dateGroup}>
            <Calendar size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {createdDateStr}
            </Text>
          </View>

          <View style={styles.downloadsGroup}>
            <Download size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {formatNumber(dataset.downloadsCount)} {dataset.downloadsCount === 1 ? 'download' : 'downloads'}
            </Text>
          </View>
        </View>

        {/* Section: About Dataset */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>About Dataset</Text>
          <Text style={[styles.aboutDescription, { color: colors.textSecondary }]}>
            {stripHtml(dataset.description) || 'No description provided.'}
          </Text>
        </View>

        {/* Section: ZIP Contents (if ZIP file) */}
        {isZip && zipEntries && zipEntries.length > 0 ? (
          <View style={styles.sectionContainer}>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              Archive Files ({zipEntries.length})
            </Text>
            <View style={styles.zipEntriesList}>
              {zipEntries.map((entry) => {
                const isSelected = selectedZipEntry === entry.name;
                return (
                  <TouchableOpacity
                    key={entry.name}
                    style={[
                      styles.zipEntryRow,
                      {
                        backgroundColor: isSelected ? (isDark ? '#1E3A8A' : '#EFF6FF') : colors.cardBg,
                        borderColor: isSelected ? '#2563EB' : colors.border,
                      },
                    ]}
                    onPress={() => {
                      if (entry.previewable) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedZipEntry(isSelected ? null : entry.name);
                      }
                    }}>
                    <FileSpreadsheet size={16} color={entry.previewable ? '#2563EB' : colors.textSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.zipEntryName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {entry.name}
                      </Text>
                      <Text style={[styles.zipEntryMeta, { color: colors.textSecondary }]}>
                        {formatFileSize(entry.size)}
                      </Text>
                    </View>
                    {entry.previewable ? (
                      <View style={[styles.previewBadge, { backgroundColor: isSelected ? '#2563EB' : '#F1F5F9' }]}>
                        <Eye size={12} color={isSelected ? '#FFFFFF' : '#475569'} />
                        <Text style={[styles.previewBadgeText, { color: isSelected ? '#FFFFFF' : '#475569' }]}>
                          {isSelected ? 'Viewing' : 'Preview'}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Section: Data preview (Image 3) */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Data preview</Text>

          <View style={[styles.previewCard, { borderColor: colors.border, backgroundColor: colors.cardBg }]}>
            {/* Table Header: Filename & Actions */}
            <View style={[styles.previewCardHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.previewFilename, { color: colors.textPrimary }]} numberOfLines={1}>
                {selectedZipEntry || dataset.fileName || `${dataset.slug}.${formatKey}`}
                <Text style={{ fontWeight: '400', color: colors.textSecondary }}>
                  {' '}({formatFileSize(dataset.fileSize)})
                </Text>
              </Text>

              <View style={styles.previewHeaderActions}>
                <TouchableOpacity onPress={handleDownload} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Download size={16} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleShare} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Maximize2 size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Table Subheader: Compact / Column Tabs & Columns Count */}
            <View style={[styles.tableSubheader, { borderBottomColor: colors.border }]}>
              <View style={styles.tableTabGroup}>
                <TouchableOpacity
                  style={[
                    styles.tableTab,
                    previewTab === 'compact' && [styles.tableTabActive, { borderBottomColor: colors.primary }],
                  ]}
                  onPress={() => setPreviewTab('compact')}>
                  <Text
                    style={[
                      styles.tableTabText,
                      { color: previewTab === 'compact' ? colors.textPrimary : colors.textSecondary, fontWeight: previewTab === 'compact' ? '700' : '500' },
                    ]}>
                    Compact
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tableTab,
                    previewTab === 'column' && [styles.tableTabActive, { borderBottomColor: colors.primary }],
                  ]}
                  onPress={() => setPreviewTab('column')}>
                  <Text
                    style={[
                      styles.tableTabText,
                      { color: previewTab === 'column' ? colors.textPrimary : colors.textSecondary, fontWeight: previewTab === 'column' ? '700' : '500' },
                    ]}>
                    Column
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.columnsCountText, { color: colors.textSecondary }]}>
                {activeHeaders.length} of {activeHeaders.length} columns ∨
              </Text>
            </View>

            {/* Table Content */}
            {isZipPreviewLoading ? (
              <View style={styles.tableLoading}>
                <ActivityIndicator color={colors.primary} size="small" />
                <Text style={{ marginTop: 8, fontSize: 12, color: colors.textSecondary }}>
                  Parsing data rows...
                </Text>
              </View>
            ) : activeHeaders.length > 0 && activeRows.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View>
                  {/* Column Headers */}
                  <View style={[styles.tableHeaderRow, { backgroundColor: colors.tableHeaderBg, borderBottomColor: colors.border }]}>
                    <View style={[styles.tableIndexCell, { borderRightColor: colors.border }]}>
                      <Text style={[styles.tableHeaderText, { color: colors.textSecondary }]}>#</Text>
                    </View>
                    {activeHeaders.map((header: string) => (
                      <View key={header} style={[styles.tableCell, { borderRightColor: colors.border }]}>
                        <Text style={[styles.tableHeaderText, { color: colors.textPrimary }]} numberOfLines={1}>
                          {header}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Data Rows */}
                  {activeRows.slice(0, 100).map((row: any, idx: number) => (
                    <View
                      key={idx}
                      style={[
                        styles.tableDataRow,
                        {
                          backgroundColor: idx % 2 === 0 ? colors.cardBg : (isDark ? '#172033' : '#FAFAFA'),
                          borderBottomColor: colors.border,
                        },
                      ]}>
                      <View style={[styles.tableIndexCell, { borderRightColor: colors.border }]}>
                        <Text style={[styles.cellText, { color: colors.textSecondary }]}>{idx + 1}</Text>
                      </View>
                      {activeHeaders.map((header: string) => (
                        <View key={header} style={[styles.tableCell, { borderRightColor: colors.border }]}>
                          <Text style={[styles.cellText, { color: colors.cellText }]} numberOfLines={1}>
                            {String(row[header] ?? '')}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.tableEmpty}>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  Preview table is extracted for CSV, JSON, and XLSX files. Download file to view complete records.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Section: Versions (Image 4) */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Versions</Text>

          <View style={[styles.versionCard, { borderColor: colors.border, backgroundColor: colors.cardBg }]}>
            <View style={styles.versionCardLeft}>
              <Text style={[styles.versionTitle, { color: colors.textPrimary }]}>
                Version {dataset.version || versions?.[0]?.versionNumber || 1} <Text style={{ color: colors.textSecondary, fontWeight: '400' }}>(Current)</Text>
              </Text>
              <Text style={[styles.versionSubtitle, { color: colors.textSecondary }]}>
                {createdDateStr} • {versions?.[0]?.changelog || 'Initial release'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </View>

        {/* Primary Action Buttons: Big Download + Upvote & Bookmark (Image 4) */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.mainDownloadButton}
            onPress={handleDownload}
            disabled={isDownloading}
            activeOpacity={0.85}>
            {isDownloading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Download size={18} color="#FFFFFF" />
                <Text style={styles.mainDownloadButtonText}>Download</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.secondaryButtonsRow}>
            <TouchableOpacity
              style={[
                styles.secondaryButton,
                { borderColor: hasUpvoted ? '#2563EB' : colors.border, backgroundColor: colors.cardBg },
              ]}
              onPress={toggleUpvote}
              activeOpacity={0.8}>
              <ThumbsUp
                size={16}
                color={hasUpvoted ? '#2563EB' : colors.textPrimary}
                fill={hasUpvoted ? '#2563EB' : 'transparent'}
              />
              <Text style={[styles.secondaryButtonText, { color: hasUpvoted ? '#2563EB' : colors.textPrimary }]}>
                Upvote ({formatNumber(upvoteCount)})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryButton,
                { borderColor: hasBookmarked ? '#F59E0B' : colors.border, backgroundColor: colors.cardBg },
              ]}
              onPress={toggleBookmark}
              activeOpacity={0.8}>
              <Bookmark
                size={16}
                color={hasBookmarked ? '#F59E0B' : colors.textPrimary}
                fill={hasBookmarked ? '#F59E0B' : 'transparent'}
              />
              <Text style={[styles.secondaryButtonText, { color: hasBookmarked ? '#F59E0B' : colors.textPrimary }]}>
                {hasBookmarked ? 'Bookmarked' : 'Bookmark'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Specifications Grid: 2-columns with icons (Image 4) */}
        <View style={styles.specsGrid}>
          <View style={styles.specItem}>
            <View style={styles.specLabelRow}>
              <HardDrive size={15} color={colors.textSecondary} />
              <Text style={[styles.specLabel, { color: colors.textSecondary }]}>File size</Text>
            </View>
            <Text style={[styles.specValue, { color: colors.textPrimary }]}>
              {formatFileSize(dataset.fileSize)}
            </Text>
          </View>

          <View style={styles.specItem}>
            <View style={styles.specLabelRow}>
              <Database size={15} color={colors.textSecondary} />
              <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Rows</Text>
            </View>
            <Text style={[styles.specValue, { color: colors.textPrimary }]}>
              {activeRows.length > 0 ? formatNumber(activeRows.length) : 'N/A'}
            </Text>
          </View>

          <View style={styles.specItem}>
            <View style={styles.specLabelRow}>
              <ColumnsIcon size={15} color={colors.textSecondary} />
              <Text style={[styles.specLabel, { color: colors.textSecondary }]}>Columns</Text>
            </View>
            <Text style={[styles.specValue, { color: colors.textPrimary }]}>
              {activeHeaders.length > 0 ? activeHeaders.length : 'N/A'}
            </Text>
          </View>

          <View style={styles.specItem}>
            <View style={styles.specLabelRow}>
              <FileCode size={15} color={colors.textSecondary} />
              <Text style={[styles.specLabel, { color: colors.textSecondary }]}>File name</Text>
            </View>
            <Text style={[styles.specValue, { color: colors.textPrimary }]} numberOfLines={1}>
              {dataset.fileName || `${dataset.slug}.${formatKey}`}
            </Text>
          </View>
        </View>

        {/* Tags Section (Image 4) */}
        {dataset.tags && dataset.tags.length > 0 ? (
          <View style={styles.sectionContainer}>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Tags</Text>
            <View style={styles.tagsRow}>
              {dataset.tags.map((tag) => (
                <View
                  key={tag}
                  style={[
                    styles.tagPill,
                    { backgroundColor: colors.tagBg, borderColor: colors.tagBorder },
                  ]}>
                  <Text style={[styles.tagPillText, { color: colors.textPrimary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Author Card at Bottom (Image 4) */}
        <TouchableOpacity
          style={[styles.authorCard, { borderColor: colors.border, backgroundColor: colors.cardBg }]}
          onPress={handleAuthorPress}
          activeOpacity={0.8}>
          <View style={styles.authorCardHeader}>
            {dataset.author?.avatarUrl ? (
              <Image source={{ uri: dataset.author.avatarUrl }} style={styles.authorCardAvatar} />
            ) : (
              <View style={[styles.authorCardAvatarFallback, { backgroundColor: '#3B82F6' }]}>
                <Text style={styles.authorCardInitial}>
                  {(dataset.author?.name || 'V')[0].toUpperCase()}
                </Text>
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Text style={[styles.authorCardName, { color: colors.textPrimary }]}>
                {dataset.author?.name || 'Seng Visal'}
              </Text>
              <Text style={[styles.authorCardRole, { color: colors.textSecondary }]}>
                Data Publisher
              </Text>
            </View>
          </View>

          <Text style={[styles.authorCardBio, { color: colors.textSecondary }]}>
            {(dataset.author as any)?.bio || 'Data Publisher & Open Data Contributor'}
          </Text>

          <View style={styles.viewProfileRow}>
            <Text style={[styles.viewProfileText, { color: colors.textPrimary }]}>View Profile</Text>
            <ArrowRight size={15} color={colors.textPrimary} />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  appBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconNavButton: {
    padding: 4,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 32,
    height: 32,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  formatPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  formatText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.6,
    marginBottom: 14,
  },
  authorMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 24,
  },
  authorLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  avatarFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  authorName: {
    fontSize: 13,
    fontWeight: '700',
  },
  dateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  downloadsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12.5,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  aboutDescription: {
    fontSize: 14,
    lineHeight: 22,
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  previewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  previewFilename: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1,
  },
  previewHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tableSubheader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  tableTabGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  tableTab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tableTabActive: {
    borderBottomWidth: 2,
  },
  tableTabText: {
    fontSize: 13,
  },
  columnsCountText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tableDataRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tableIndexCell: {
    width: 44,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  tableCell: {
    width: 140,
    paddingHorizontal: 10,
    paddingVertical: 9,
    justifyContent: 'center',
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  tableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cellText: {
    fontSize: 12,
  },
  tableLoading: {
    padding: 24,
    alignItems: 'center',
  },
  tableEmpty: {
    padding: 24,
    alignItems: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  versionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  versionCardLeft: {
    gap: 4,
  },
  versionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  versionSubtitle: {
    fontSize: 12,
  },
  actionsSection: {
    marginBottom: 28,
    gap: 10,
  },
  mainDownloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    paddingVertical: 14,
    borderRadius: 10,
  },
  mainDownloadButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 28,
  },
  specItem: {
    width: '46%',
    gap: 4,
  },
  specLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  specLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  specValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  authorCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 12,
    marginTop: 8,
  },
  authorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  authorCardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  authorCardAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorCardInitial: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  authorCardName: {
    fontSize: 15,
    fontWeight: '700',
  },
  authorCardRole: {
    fontSize: 12,
  },
  authorCardBio: {
    fontSize: 13,
    lineHeight: 18,
  },
  viewProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewProfileText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  zipEntriesList: {
    gap: 8,
  },
  zipEntryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  zipEntryName: {
    fontSize: 13,
    fontWeight: '600',
  },
  zipEntryMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  previewBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 20,
    flex: 1,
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
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
