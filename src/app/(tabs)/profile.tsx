import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  User as UserIcon,
  LogIn,
  LogOut,
  Layers,
  Download,
  ThumbsUp,
  Archive,
  Trash2,
  Edit3,
  X,
  Check,
  ArchiveRestore,
  ExternalLink,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { datasetsApi } from '@/api/datasets.api';
import { formatNumber } from '@/utils/formatters';
import { DatasetCard } from '@/components/dataset/DatasetCard';

type ProfileTab = 'my-datasets' | 'archived';

export default function ProfileScreen() {
  const router = useRouter();
  const isDark = false;
  const { user, isAuthenticated, logout, updateUser } = useAuthStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('my-datasets');
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [isUpdating, setIsUpdating] = useState(false);

  const colors = {
    bg: isDark ? '#0B0F19' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    primary: '#2563EB',
    chipBg: isDark ? '#1E293B' : '#F1F5F9',
    dangerBg: isDark ? '#450A0A' : '#FEE2E2',
    dangerText: '#EF4444',
  };

  // 1. Fetch user's published datasets (GET /api/users/me/datasets)
  const {
    data: myDatasetsData,
    isLoading: isDatasetsLoading,
    refetch: refetchDatasets,
  } = useQuery({
    queryKey: ['myDatasets', user?.id],
    queryFn: () => authApi.getMyDatasets({ limit: 50 }),
    enabled: isAuthenticated,
  });

  // 2. Fetch user's archived datasets (GET /api/users/me/archived)
  const {
    data: myArchivedData,
    isLoading: isArchivedLoading,
    refetch: refetchArchived,
  } = useQuery({
    queryKey: ['myArchived', user?.id],
    queryFn: () => authApi.getMyArchived({ limit: 50 }),
    enabled: isAuthenticated && activeTab === 'archived',
  });

  const myDatasets = myDatasetsData?.data || [];
  const myArchived = myArchivedData?.data || [];

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Promise.all([refetchDatasets(), refetchArchived()]);
  };

  const handleOpenEdit = () => {
    setEditName(user?.name || '');
    setEditBio(user?.bio || '');
    setIsEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Name Required', 'Please enter your display name.');
      return;
    }

    try {
      setIsUpdating(true);
      const updated = await authApi.updateProfile({
        name: editName.trim(),
        bio: editBio.trim(),
      });
      await updateUser(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditModalVisible(false);
    } catch {
      Alert.alert('Update Failed', 'Could not update profile information.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleArchiveDataset = async (datasetId: string) => {
    Alert.alert(
      'Archive Dataset',
      'This dataset will be hidden from public discovery. You can unarchive it at any time.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: async () => {
            try {
              await datasetsApi.archiveDataset(datasetId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Promise.all([refetchDatasets(), refetchArchived()]);
            } catch {
              Alert.alert('Error', 'Failed to archive dataset.');
            }
          },
        },
      ]
    );
  };

  const handleUnarchiveDataset = async (datasetId: string) => {
    try {
      await datasetsApi.unarchiveDataset(datasetId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Promise.all([refetchDatasets(), refetchArchived()]);
    } catch {
      Alert.alert('Error', 'Failed to restore dataset.');
    }
  };

  const handleDeleteDataset = async (datasetId: string) => {
    Alert.alert(
      'Delete Dataset',
      'Are you sure you want to permanently delete this dataset and its storage files? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              await datasetsApi.deleteDataset(datasetId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Promise.all([refetchDatasets(), refetchArchived()]);
            } catch {
              Alert.alert('Error', 'Failed to delete dataset.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? All your published datasets, bookmarks, and metadata will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            try {
              await authApi.deleteAccount();
              await logout();
            } catch {
              Alert.alert('Error', 'Failed to delete account.');
            }
          },
        },
      ]
    );
  };

  // Unauthenticated Guest State
  if (!isAuthenticated || !user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={styles.guestContainer}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.chipBg }]}>
            <UserIcon size={44} color="#94A3B8" />
          </View>
          <Text style={[styles.guestTitle, { color: colors.textPrimary }]}>Guest Explorer</Text>
          <Text style={[styles.guestSubtitle, { color: colors.textSecondary }]}>
            Sign in with Google to publish datasets, save bookmarks across devices, and manage your contributions.
          </Text>

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.85}>
            <LogIn size={18} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Calculate totals from published datasets
  const totalDownloads = myDatasets.reduce((sum, d) => sum + (d.downloadsCount || 0), 0);
  const totalUpvotes = myDatasets.reduce((sum, d) => sum + (d.upvotesCount || 0), 0);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isDatasetsLoading || isArchivedLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }>
        {/* Profile Card Header */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.cardBg, borderColor: colors.border },
          ]}>
          <View style={styles.avatarRow}>
            {user.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.profileAvatar} />
            ) : (
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarInitial}>{(user.name || 'U')[0].toUpperCase()}</Text>
              </View>
            )}

            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {user.name}
                </Text>
                <TouchableOpacity
                  onPress={handleOpenEdit}
                  style={styles.editBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Edit3 size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.userHandle, { color: colors.textSecondary }]}>
                @{user.username || 'user'}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user.email}</Text>
            </View>
          </View>

          {user.bio ? (
            <Text style={[styles.userBio, { color: colors.textSecondary }]}>{user.bio}</Text>
          ) : null}

          {/* Metrics Ribbon */}
          <View style={[styles.metricsRow, { borderColor: colors.border }]}>
            <View style={styles.metricItem}>
              <Layers size={16} color="#2563EB" />
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>
                {formatNumber(myDatasets.length)}
              </Text>
              <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Datasets</Text>
            </View>

            <View style={styles.metricItem}>
              <Download size={16} color="#16A34A" />
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>
                {formatNumber(totalDownloads)}
              </Text>
              <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Downloads</Text>
            </View>

            <View style={styles.metricItem}>
              <ThumbsUp size={16} color="#9333EA" />
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>
                {formatNumber(totalUpvotes)}
              </Text>
              <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Upvotes</Text>
            </View>
          </View>

          {/* Action Row */}
          <View style={styles.profileActionRow}>
            <TouchableOpacity
              style={[
                styles.smallActionBtn,
                { backgroundColor: colors.chipBg, borderColor: colors.border },
              ]}
              onPress={() => router.push({ pathname: '/user/[id]' as any, params: { id: user.id } })}>
              <ExternalLink size={14} color={colors.textPrimary} />
              <Text style={[styles.smallActionText, { color: colors.textPrimary }]}>
                Public View
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.smallActionBtn, { backgroundColor: colors.dangerBg }]}
              onPress={() => logout()}>
              <LogOut size={14} color={colors.dangerText} />
              <Text style={[styles.smallActionText, { color: colors.dangerText }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Switcher: Published vs Archived */}
        <View style={[styles.tabSegment, { backgroundColor: colors.chipBg }]}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'my-datasets' && [styles.tabBtnActive, { backgroundColor: colors.cardBg }],
            ]}
            onPress={() => setActiveTab('my-datasets')}>
            <Text
              style={[
                styles.tabBtnText,
                { color: activeTab === 'my-datasets' ? colors.primary : colors.textSecondary },
              ]}>
              My Datasets ({myDatasets.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'archived' && [styles.tabBtnActive, { backgroundColor: colors.cardBg }],
            ]}
            onPress={() => setActiveTab('archived')}>
            <Text
              style={[
                styles.tabBtnText,
                { color: activeTab === 'archived' ? colors.primary : colors.textSecondary },
              ]}>
              Archived ({myArchived.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Dataset Feed: Active or Archived */}
        {activeTab === 'my-datasets' ? (
          myDatasets.length > 0 ? (
            myDatasets.map((ds) => (
              <View key={ds.id} style={{ marginBottom: 12 }}>
                <DatasetCard dataset={ds} />
                <View style={styles.cardManageBar}>
                  <TouchableOpacity
                    style={[styles.manageBtn, { borderColor: colors.border }]}
                    onPress={() => handleArchiveDataset(ds.id)}>
                    <Archive size={13} color={colors.textSecondary} />
                    <Text style={[styles.manageBtnText, { color: colors.textSecondary }]}>
                      Archive
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.manageBtn, { borderColor: colors.dangerBg }]}
                    onPress={() => handleDeleteDataset(ds.id)}>
                    <Trash2 size={13} color={colors.dangerText} />
                    <Text style={[styles.manageBtnText, { color: colors.dangerText }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
              ]}>
              <Layers size={36} color="#94A3B8" style={{ marginBottom: 10 }} />
              <Text style={[styles.emptyBoxTitle, { color: colors.textPrimary }]}>
                No datasets published yet
              </Text>
              <Text style={[styles.emptyBoxSubtitle, { color: colors.textSecondary }]}>
                Publish your first Cambodian dataset using the Upload tab.
              </Text>
            </View>
          )
        ) : myArchived.length > 0 ? (
          myArchived.map((ds) => (
            <View key={ds.id} style={{ marginBottom: 12 }}>
              <DatasetCard dataset={ds} />
              <View style={styles.cardManageBar}>
                <TouchableOpacity
                  style={[styles.manageBtn, { borderColor: colors.primary }]}
                  onPress={() => handleUnarchiveDataset(ds.id)}>
                  <ArchiveRestore size={13} color={colors.primary} />
                  <Text style={[styles.manageBtnText, { color: colors.primary }]}>
                    Restore Dataset
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.manageBtn, { borderColor: colors.dangerBg }]}
                  onPress={() => handleDeleteDataset(ds.id)}>
                  <Trash2 size={13} color={colors.dangerText} />
                  <Text style={[styles.manageBtnText, { color: colors.dangerText }]}>
                    Delete Permanently
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}>
            <Archive size={36} color="#94A3B8" style={{ marginBottom: 10 }} />
            <Text style={[styles.emptyBoxTitle, { color: colors.textPrimary }]}>
              No archived datasets
            </Text>
            <Text style={[styles.emptyBoxSubtitle, { color: colors.textSecondary }]}>
              Archived datasets will appear here for safe keeping and restoration.
            </Text>
          </View>
        )}

        {/* Danger Zone: Account Deletion */}
        <View style={styles.dangerZone}>
          <TouchableOpacity onPress={handleDeleteAccount} style={styles.deleteAccountBtn}>
            <Text style={styles.deleteAccountText}>Delete Account & Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={isEditModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={[styles.modalLabel, { color: colors.textPrimary }]}>Display Name</Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: colors.chipBg,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={editName}
                onChangeText={setEditName}
                placeholder="Your full name"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={[styles.modalLabel, { color: colors.textPrimary }]}>Bio</Text>
              <TextInput
                style={[
                  styles.modalTextArea,
                  {
                    backgroundColor: colors.chipBg,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                value={editBio}
                onChangeText={setEditBio}
                placeholder="A short bio about yourself..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={3}
              />

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveProfile}
                disabled={isUpdating}>
                <Check size={16} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>
                  {isUpdating ? 'Saving...' : 'Save Profile'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  profileCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  editBtn: {
    padding: 4,
  },
  userHandle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  userEmail: {
    fontSize: 12,
    marginTop: 2,
  },
  userBio: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    marginTop: 16,
  },
  metricItem: {
    alignItems: 'center',
    gap: 4,
  },
  metricVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  metricLbl: {
    fontSize: 11,
    fontWeight: '500',
  },
  profileActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  smallActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabSegment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    marginBottom: 14,
    gap: 2,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  tabBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardManageBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: -4,
    marginBottom: 12,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  manageBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyBoxTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyBoxSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  dangerZone: {
    marginTop: 32,
    alignItems: 'center',
  },
  deleteAccountBtn: {
    padding: 10,
  },
  deleteAccountText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  guestContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  guestTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  guestSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalForm: {
    gap: 12,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  modalTextArea: {
    height: 80,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
