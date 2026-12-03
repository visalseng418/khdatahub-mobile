import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Share,
  ActionSheetIOS,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Download,
  ThumbsUp,
  Paperclip,
  MoreHorizontal,
  Table,
  FolderArchive,
  FileText,
  Code,
  FileCode,
} from 'lucide-react-native';
import { Dataset } from '@/types';
import { CATEGORY_MAP } from '@/constants/categories';
import { formatFileSize, formatNumber, stripHtml } from '@/utils/formatters';
import { useUpvote } from '@/hooks/useUpvote';
import { useBookmark } from '@/hooks/useBookmark';

interface DatasetCardProps {
  dataset: Dataset;
}

export function DatasetCard({ dataset }: DatasetCardProps) {
  const router = useRouter();
  const isDark = false;

  const categoryInfo = CATEGORY_MAP[dataset.category] || {
    name: dataset.category ? dataset.category.charAt(0).toUpperCase() + dataset.category.slice(1) : 'General',
    color: '#1D4ED8',
    bgColor: '#DBEAFE',
  };

  const format = (dataset.format || 'csv').toLowerCase();

  const { count: upvoteCount } = useUpvote(
    dataset.id,
    dataset.hasUpvoted,
    dataset.upvotesCount
  );

  const { hasBookmarked, toggleBookmark } = useBookmark(
    dataset.id,
    dataset.hasBookmarked,
    dataset.bookmarksCount,
    dataset
  );

  const colors = {
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    formatBadgeBg: isDark ? '#0F172A' : '#FAFAFA',
    formatBadgeBorder: isDark ? '#334155' : '#E2E8F0',
    metaText: isDark ? '#94A3B8' : '#64748B',
  };

  const handleCardPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/dataset/[slug]' as any,
      params: { slug: dataset.slug || dataset.id, id: dataset.id },
    });
  };

  const handleAuthorPress = (e: any) => {
    e.stopPropagation();
    const authorId = dataset.author?.id || dataset.authorId;
    if (authorId) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(`/user/${authorId}` as any);
    }
  };

  const handleMorePress = (e: any) => {
    e.stopPropagation();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', hasBookmarked ? 'Remove Bookmark' : 'Bookmark Dataset', 'Share Dataset'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            toggleBookmark();
          } else if (buttonIndex === 2) {
            Share.share({
              title: dataset.title,
              message: `${dataset.title} — KH DataHub Open Data Catalog\nhttps://khdatahub.org/dataset/${dataset.slug}`,
            });
          }
        }
      );
    } else {
      Alert.alert(
        dataset.title,
        'Dataset Options',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: hasBookmarked ? 'Remove Bookmark' : 'Bookmark Dataset',
            onPress: () => toggleBookmark(),
          },
          {
            text: 'Share',
            onPress: () => {
              Share.share({
                title: dataset.title,
                message: `${dataset.title} — KH DataHub Open Data Catalog\nhttps://khdatahub.org/dataset/${dataset.slug}`,
              });
            },
          },
        ]
      );
    }
  };

  const renderFormatIcon = () => {
    const iconColor = colors.textPrimary;
    const iconSize = 13;
    switch (format) {
      case 'xlsx':
        return <Table size={iconSize} color={iconColor} />;
      case 'zip':
        return <FolderArchive size={iconSize} color={iconColor} />;
      case 'json':
        return <Code size={iconSize} color={iconColor} />;
      case 'parquet':
        return <FileCode size={iconSize} color={iconColor} />;
      case 'csv':
      default:
        return <FileText size={iconSize} color={iconColor} />;
    }
  };

  const cleanDescription = stripHtml(dataset.description);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: colors.cardBg, borderColor: colors.border },
      ]}
      onPress={handleCardPress}
      activeOpacity={0.88}>
      {/* Top Row: Category Pill & More Button */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.categoryPill,
            { backgroundColor: isDark ? '#1E293B' : categoryInfo.bgColor },
          ]}>
          <Text style={[styles.categoryText, { color: categoryInfo.color }]}>
            {categoryInfo.name}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleMorePress}
          style={styles.moreButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <MoreHorizontal size={18} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {/* Title */}
      <Text
        style={[styles.title, { color: colors.textPrimary }]}
        numberOfLines={2}
        ellipsizeMode="tail">
        {dataset.title}
      </Text>

      {/* Description */}
      {cleanDescription ? (
        <Text
          style={[styles.description, { color: colors.textSecondary }]}
          numberOfLines={3}
          ellipsizeMode="tail">
          {cleanDescription}
        </Text>
      ) : null}

      {/* Format Badge & Author Row */}
      <View style={styles.formatAndAuthorRow}>
        <View
          style={[
            styles.formatBadge,
            {
              backgroundColor: colors.formatBadgeBg,
              borderColor: colors.formatBadgeBorder,
            },
          ]}>
          {renderFormatIcon()}
          <Text style={[styles.formatText, { color: colors.textPrimary }]}>
            {format.toUpperCase()}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.authorGroup}
          onPress={handleAuthorPress}
          activeOpacity={0.7}>
          <Text style={[styles.authorLabel, { color: colors.textSecondary }]}>By</Text>
          <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
            {dataset.author?.name || 'Visal Seng'}
          </Text>
          {dataset.author?.avatarUrl ? (
            <Image
              source={{ uri: dataset.author.avatarUrl }}
              style={styles.authorAvatar}
            />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: categoryInfo.color }]}>
              <Text style={styles.avatarInitial}>
                {(dataset.author?.name || 'V')[0].toUpperCase()}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Bottom Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <Paperclip size={13} color={colors.metaText} />
          <Text style={[styles.metricText, { color: colors.metaText }]}>
            {formatFileSize(dataset.fileSize)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Download size={13} color={colors.metaText} />
          <Text style={[styles.metricText, { color: colors.metaText }]}>
            {formatNumber(dataset.downloadsCount)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <ThumbsUp size={13} color={colors.metaText} />
          <Text style={[styles.metricText, { color: colors.metaText }]}>
            {formatNumber(upvoteCount)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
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
  moreButton: {
    padding: 2,
  },
  title: {
    fontSize: 17.5,
    fontWeight: '700',
    lineHeight: 23,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  formatAndAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  formatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  formatText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  authorGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  authorLabel: {
    fontSize: 12,
    fontWeight: '400',
  },
  authorName: {
    fontSize: 12.5,
    fontWeight: '600',
    maxWidth: 120,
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
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 12,
    fontWeight: '400',
  },
});
