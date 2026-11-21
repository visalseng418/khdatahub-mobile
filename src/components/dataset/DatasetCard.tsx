import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Download, ThumbsUp, Bookmark } from 'lucide-react-native';
import { Dataset } from '@/types';
import { CATEGORY_MAP } from '@/constants/categories';
import { FORMAT_MAP } from '@/constants/formats';
import { formatFileSize, formatRelativeTime, formatNumber, stripHtml } from '@/utils/formatters';
import { useUpvote } from '@/hooks/useUpvote';
import { useBookmark } from '@/hooks/useBookmark';

interface DatasetCardProps {
  dataset: Dataset;
}

export function DatasetCard({ dataset }: DatasetCardProps) {
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';

  const categoryInfo = CATEGORY_MAP[dataset.category] || {
    name: dataset.category,
    color: '#6366F1',
    bgColor: '#EEF2FF',
  };

  const formatKey = dataset.format?.toLowerCase() as keyof typeof FORMAT_MAP;
  const formatInfo = FORMAT_MAP[formatKey] || {
    label: (dataset.format || 'FILE').toUpperCase(),
    badgeColor: '#6B7280',
    badgeBg: '#F3F4F6',
  };

  const { hasUpvoted, count: upvoteCount, toggleUpvote } = useUpvote(
    dataset.id,
    dataset.hasUpvoted,
    dataset.upvotesCount
  );

  const { hasBookmarked, toggleBookmark } = useBookmark(
    dataset.id,
    dataset.hasBookmarked,
    dataset.bookmarksCount
  );

  const colors = {
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    hoverBg: isDark ? '#2D3748' : '#F8FAFC',
    badgeText: isDark ? '#F1F5F9' : '#1E293B',
  };

  const handleCardPress = () => {
    router.push({
      pathname: '/dataset/[slug]' as any,
      params: { slug: dataset.slug, id: dataset.id },
    });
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
      {/* Top Badges Row */}
      <View style={styles.badgeRow}>
        <View style={styles.badgeGroup}>
          <View
            style={[
              styles.categoryPill,
              { backgroundColor: isDark ? '#1E293B' : categoryInfo.bgColor },
            ]}>
            <View style={[styles.colorDot, { backgroundColor: categoryInfo.color }]} />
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

        <Text style={[styles.fileSizeText, { color: colors.textSecondary }]}>
          {formatFileSize(dataset.fileSize)}
        </Text>
      </View>

      {/* Title */}
      <Text
        style={[styles.title, { color: colors.textPrimary }]}
        numberOfLines={2}
        ellipsizeMode="tail">
        {dataset.title}
      </Text>

      {/* Description excerpt */}
      {cleanDescription ? (
        <Text
          style={[styles.description, { color: colors.textSecondary }]}
          numberOfLines={2}
          ellipsizeMode="tail">
          {cleanDescription}
        </Text>
      ) : null}

      {/* Author and Date Row */}
      <View style={styles.authorRow}>
        <View style={styles.authorInfo}>
          {dataset.author?.avatarUrl ? (
            <Image
              source={{ uri: dataset.author.avatarUrl }}
              style={styles.authorAvatar}
            />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: categoryInfo.color }]}>
              <Text style={styles.avatarInitial}>
                {(dataset.author?.name || 'K')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={[styles.authorName, { color: colors.textPrimary }]}>
            {dataset.author?.name || 'Cambodian Contributor'}
          </Text>
          <Text style={[styles.dotSeparator, { color: colors.textSecondary }]}>•</Text>
          <Text style={[styles.timeText, { color: colors.textSecondary }]}>
            {formatRelativeTime(dataset.createdAt)}
          </Text>
        </View>
      </View>

      {/* Bottom Action Footer */}
      <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
        {/* Downloads count */}
        <View style={styles.statItem}>
          <Download size={15} color={colors.textSecondary} />
          <Text style={[styles.statValue, { color: colors.textSecondary }]}>
            {formatNumber(dataset.downloadsCount)}
          </Text>
        </View>

        <View style={styles.interactiveActions}>
          {/* Upvote Button */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              hasUpvoted && styles.upvotedActiveButton,
            ]}
            onPress={(e) => {
              e.stopPropagation();
              toggleUpvote();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <ThumbsUp
              size={15}
              color={hasUpvoted ? '#2563EB' : colors.textSecondary}
              fill={hasUpvoted ? '#2563EB' : 'transparent'}
            />
            <Text
              style={[
                styles.actionCount,
                { color: hasUpvoted ? '#2563EB' : colors.textSecondary },
              ]}>
              {formatNumber(upvoteCount)}
            </Text>
          </TouchableOpacity>

          {/* Bookmark Button */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              hasBookmarked && styles.bookmarkedActiveButton,
            ]}
            onPress={(e) => {
              e.stopPropagation();
              toggleBookmark();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Bookmark
              size={15}
              color={hasBookmarked ? '#F59E0B' : colors.textSecondary}
              fill={hasBookmarked ? '#F59E0B' : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 5,
  },
  colorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  formatPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  formatText: {
    fontSize: 10,
    fontWeight: '800',
  },
  fileSizeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  avatarFallback: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  authorName: {
    fontSize: 12,
    fontWeight: '600',
  },
  dotSeparator: {
    fontSize: 11,
  },
  timeText: {
    fontSize: 11,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  interactiveActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  upvotedActiveButton: {
    backgroundColor: '#EFF6FF',
  },
  bookmarkedActiveButton: {
    backgroundColor: '#FFFBEB',
  },
  actionCount: {
    fontSize: 12,
    fontWeight: '600',
  },
});
