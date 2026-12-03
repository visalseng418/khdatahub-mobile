import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import {
  UploadCloud,
  FileCheck,
  X,
  Plus,
  Tag as TagIcon,
  Globe,
  Lock,
  ArrowRight,
  LogIn,
  CheckCircle2,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { datasetsApi } from '@/api/datasets.api';
import { CATEGORIES } from '@/constants/categories';
import { formatFileSize } from '@/utils/formatters';
import { DatasetCategory } from '@/types';
import { Toast, ToastType } from '@/components/common/Toast';

export default function UploadScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDark = false;
  const { isAuthenticated } = useAuthStore();

  const [toast, setToast] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    type: ToastType;
    actionLabel?: string;
    onAction?: () => void;
  }>({ visible: false, title: '', type: 'success' });

  const showToast = (
    toastTitle: string,
    message: string,
    type: ToastType = 'error',
    actionLabel?: string,
    onAction?: () => void
  ) => {
    setToast({ visible: true, title: toastTitle, message, type, actionLabel, onAction });
  };

  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DatasetCategory>('economics');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['cambodia']);
  const [isPublic, setIsPublic] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const colors = {
    bg: isDark ? '#0B0F19' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#2563EB',
    inputBg: isDark ? '#1E293B' : '#FFFFFF',
    chipBg: isDark ? '#1E293B' : '#F1F5F9',
    dropzoneBg: isDark ? '#1E293B' : '#EFF6FF',
    dropzoneBorder: isDark ? '#3B82F6' : '#93C5FD',
  };

  const handlePickDocument = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'application/json',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/zip',
          'text/plain',
          '*/*',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(file);

        // Auto-generate title from filename if title is empty
        if (!title.trim() && file.name) {
          const cleanName = file.name
            .replace(/\.[^/.]+$/, '')
            .replace(/[_-]/g, ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase());
          setTitle(cleanName);
        }
      }
    } catch (err) {
      console.warn('Document picker error:', err);
    }
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!clean) return;
    if (tags.length >= 5) {
      Alert.alert('Tag limit reached', 'A maximum of 5 tags is allowed.');
      return;
    }
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'Please sign in to publish datasets to KH DataHub.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/(auth)/login' as any) },
      ]);
      return;
    }

    if (!selectedFile) {
      showToast('File Required', 'Please choose a dataset file to upload.');
      return;
    }

    if (!title.trim() || title.trim().length < 3) {
      showToast('Title Too Short', 'Title must be at least 3 characters.');
      return;
    }

    if (!description.trim() || description.trim().length < 10) {
      showToast('Description Too Short', 'Description must be at least 10 characters.');
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsSubmitting(true);

      const formData = new FormData();
      if (Platform.OS === 'web') {
        const webFile =
          (selectedFile as any).file ??
          (await (await fetch(selectedFile.uri)).blob());
        formData.append('file', webFile, selectedFile.name);
      } else {
        formData.append('file', {
          uri: selectedFile.uri,
          name: selectedFile.name,
          type: selectedFile.mimeType || 'application/octet-stream',
        } as any);
      }
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('tags', JSON.stringify(tags));
      formData.append('isPublic', isPublic ? 'true' : 'false');

      const created = await datasetsApi.uploadDataset(formData);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Refresh feeds & profile lists
      queryClient.invalidateQueries({ queryKey: ['datasetsFeedHome'] });
      queryClient.invalidateQueries({ queryKey: ['searchDatasets'] });
      queryClient.invalidateQueries({ queryKey: ['myDatasets'] });
      queryClient.invalidateQueries({ queryKey: ['platformStats'] });

      // Reset form
      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setTags(['cambodia']);

      const openDataset = () => {
        setToast((prev) => ({ ...prev, visible: false }));
        router.push({
          pathname: '/dataset/[slug]' as any,
          params: { slug: created.slug || created.id, id: created.id },
        });
      };

      showToast(
        'Dataset Published!',
        'Your dataset is now live on KH DataHub.',
        'success',
        'View',
        openDataset
      );

      setTimeout(openDataset, 1600);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to upload dataset.';
      showToast('Upload Failed', msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // If not authenticated, show sign-in prompt callout
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.authPromptContainer}>
          <View style={[styles.iconBadge, { backgroundColor: colors.dropzoneBg }]}>
            <UploadCloud size={40} color={colors.primary} />
          </View>
          <Text style={[styles.authTitle, { color: colors.textPrimary }]}>
            Publish to KH DataHub
          </Text>
          <Text style={[styles.authSubtitle, { color: colors.textSecondary }]}>
            Share Cambodian public datasets (CSV, JSON, XLSX, Parquet, or ZIP) with researchers, students, and citizens.
          </Text>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.85}>
            <LogIn size={18} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Sign In to Publish</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <Toast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Publish Dataset</Text>
            <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
              Contribute open data to the Cambodia public catalog
            </Text>
          </View>

          {/* 1. File Selection Dropzone */}
          <Text style={[styles.label, { color: colors.textPrimary }]}>Dataset File *</Text>
          {selectedFile ? (
            <View
              style={[
                styles.fileCard,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}>
              <View style={styles.fileCardLeft}>
                <FileCheck size={28} color="#16A34A" />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.fileName, { color: colors.textPrimary }]}
                    numberOfLines={1}>
                    {selectedFile.name}
                  </Text>
                  <Text style={[styles.fileMeta, { color: colors.textSecondary }]}>
                    {formatFileSize(selectedFile.size || 0)}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedFile(null)}
                style={styles.removeFileBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.dropzone,
                { backgroundColor: colors.dropzoneBg, borderColor: colors.dropzoneBorder },
              ]}
              onPress={handlePickDocument}
              activeOpacity={0.8}>
              <UploadCloud size={36} color={colors.primary} />
              <Text style={[styles.dropzoneTitle, { color: colors.primary }]}>
                Choose File from Device
              </Text>
              <Text style={[styles.dropzoneHint, { color: colors.textSecondary }]}>
                CSV, JSON, XLSX, Parquet, ZIP, TXT (up to 500 MB)
              </Text>
            </TouchableOpacity>
          )}

          {/* 2. Title */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Dataset Title *</Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              placeholder="e.g. Cambodia Census Demographics 2023"
              placeholderTextColor={colors.textSecondary}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* 3. Category Carousel */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Category *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      isSelected
                        ? [styles.categoryChipActive, { backgroundColor: cat.color, borderColor: cat.color }]
                        : { backgroundColor: colors.chipBg, borderColor: colors.border },
                    ]}
                    onPress={() => setCategory(cat.id)}
                    activeOpacity={0.75}>
                    <View
                      style={[
                        styles.colorDot,
                        { backgroundColor: isSelected ? '#FFFFFF' : cat.color },
                      ]}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                      ]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* 4. Tags */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Tags (up to 5)
            </Text>
            <View style={styles.tagInputRow}>
              <TextInput
                style={[
                  styles.tagTextInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="Add tag (e.g. gdp, phnom-penh)..."
                placeholderTextColor={colors.textSecondary}
                value={tagInput}
                onChangeText={setTagInput}
                onSubmitEditing={handleAddTag}
                returnKeyType="done"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.addTagBtn, { backgroundColor: colors.primary }]}
                onPress={handleAddTag}>
                <Plus size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Tag Badges */}
            <View style={styles.tagWrap}>
              {tags.map((tag) => (
                <View
                  key={tag}
                  style={[
                    styles.tagBadge,
                    { backgroundColor: colors.chipBg, borderColor: colors.border },
                  ]}>
                  <TagIcon size={12} color="#2563EB" />
                  <Text style={[styles.tagBadgeText, { color: colors.textPrimary }]}>#{tag}</Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveTag(tag)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <X size={12} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>

          {/* 5. Description */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Description *</Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              placeholder="Describe the data columns, collection methodologies, and context..."
              placeholderTextColor={colors.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* 6. Visibility Switch */}
          <View
            style={[
              styles.visibilityCard,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}>
            <View style={styles.visibilityLeft}>
              {isPublic ? (
                <Globe size={20} color="#16A34A" />
              ) : (
                <Lock size={20} color="#6B7280" />
              )}
              <View>
                <Text style={[styles.visibilityTitle, { color: colors.textPrimary }]}>
                  {isPublic ? 'Public Dataset' : 'Private Dataset'}
                </Text>
                <Text style={[styles.visibilitySubtitle, { color: colors.textSecondary }]}>
                  {isPublic
                    ? 'Accessible to all researchers and students.'
                    : 'Only visible to you.'}
                </Text>
              </View>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: '#767577', true: '#93C5FD' }}
              thumbColor={isPublic ? '#2563EB' : '#f4f3f4'}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.primary },
              isSubmitting && { opacity: 0.7 },
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}>
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <CheckCircle2 size={18} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Publish Dataset</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  formGroup: {
    marginTop: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  dropzone: {
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dropzoneTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  dropzoneHint: {
    fontSize: 12,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  fileCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '700',
  },
  fileMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  removeFileBtn: {
    padding: 6,
  },
  textInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  textArea: {
    height: 100,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  categoryChipActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  colorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tagTextInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
  },
  addTagBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  tagBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  visibilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 20,
    marginBottom: 24,
  },
  visibilityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  visibilityTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  visibilitySubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 14,
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  authPromptContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  authTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  authSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
