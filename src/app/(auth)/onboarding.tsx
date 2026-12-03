import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  User as UserIcon,
  AtSign,
  FileText,
  CheckSquare,
  Square,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';

export default function OnboardingScreen() {
  const router = useRouter();
  const isDark = false;
  const { user, updateUser } = useAuthStore();

  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [acceptedTerms, setAcceptedTerms] = useState(user?.termsAccepted || false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [checkedUsername, setCheckedUsername] = useState('');
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);

  const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
  const isTooShort = cleanUsername.length < 3;
  const isCurrentUser = Boolean(user?.username && cleanUsername === user.username.toLowerCase());
  const effectiveAvailable = isTooShort
    ? null
    : isCurrentUser
    ? true
    : checkedUsername === cleanUsername
    ? isUsernameAvailable
    : null;

  // Debounced real-time username availability check
  useEffect(() => {
    if (isTooShort || isCurrentUser) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingUsername(true);
      try {
        const available = await authApi.checkUsername(cleanUsername);
        setCheckedUsername(cleanUsername);
        setIsUsernameAvailable(available);
      } catch {
        setCheckedUsername(cleanUsername);
        setIsUsernameAvailable(null);
      } finally {
        setIsCheckingUsername(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [cleanUsername, isTooShort, isCurrentUser]);

  const colors = {
    bg: isDark ? '#0F172A' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    border: isDark ? '#334155' : '#E2E8F0',
    primary: '#2563EB',
    inputBg: isDark ? '#0F172A' : '#F1F5F9',
  };

  const handleComplete = async () => {
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter your display name.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleanUsername || cleanUsername.length < 3) {
      Alert.alert('Invalid Username', 'Username must be at least 3 characters.');
      return;
    }

    if (effectiveAvailable === false) {
      Alert.alert('Username Taken', 'This username is already taken. Please choose another.');
      return;
    }

    if (!acceptedTerms) {
      Alert.alert(
        'Terms Required',
        'Please review and accept the Open Data Contribution terms to proceed.'
      );
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsSubmitting(true);

      const updated = await authApi.updateProfile({
        name: name.trim(),
        username: cleanUsername,
        bio: bio.trim(),
        termsAccepted: true,
      });

      await updateUser(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/' as any);
    } catch {
      // In demo mode or if server is unreachable, update locally
      await updateUser({
        name: name.trim(),
        username: cleanUsername,
        bio: bio.trim(),
        termsAccepted: true,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/' as any);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Welcome to KH DataHub</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Complete your contributor profile to begin sharing and accessing Cambodian open data.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            {/* Display Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Display Name *</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <UserIcon size={18} color={colors.textSecondary} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="e.g. Sovannarith Keo"
                  placeholderTextColor={colors.textSecondary}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Username */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Username *</Text>
                {isCheckingUsername ? (
                  <View style={styles.statusBadge}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={[styles.statusText, { color: colors.textSecondary }]}>Checking...</Text>
                  </View>
                ) : effectiveAvailable === true ? (
                  <View style={styles.statusBadge}>
                    <CheckCircle2 size={13} color="#16A34A" />
                    <Text style={[styles.statusText, { color: '#16A34A' }]}>Available</Text>
                  </View>
                ) : effectiveAvailable === false ? (
                  <View style={styles.statusBadge}>
                    <XCircle size={13} color="#EF4444" />
                    <Text style={[styles.statusText, { color: '#EF4444' }]}>Already taken</Text>
                  </View>
                ) : null}
              </View>

              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor:
                      effectiveAvailable === true
                        ? '#16A34A'
                        : effectiveAvailable === false
                        ? '#EF4444'
                        : colors.border,
                  },
                ]}>
                <AtSign size={18} color={colors.textSecondary} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="sovannarith_k"
                  placeholderTextColor={colors.textSecondary}
                  value={username}
                  onChangeText={(val) => setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  autoCapitalize="none"
                />
              </View>
              <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                Letters, numbers, and underscores only (min 3 characters).
              </Text>
            </View>

            {/* Bio */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Bio (Optional)</Text>
              <View style={[styles.inputWrapper, styles.bioWrapper, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <FileText size={18} color={colors.textSecondary} style={styles.bioIcon} />
                <TextInput
                  style={[styles.input, styles.bioInput, { color: colors.textPrimary }]}
                  placeholder="e.g. Economics student researching agricultural yields in Battambang..."
                  placeholderTextColor={colors.textSecondary}
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>

            {/* Terms of Service agreement */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAcceptedTerms(!acceptedTerms);
              }}
              activeOpacity={0.7}>
              {acceptedTerms ? (
                <CheckSquare size={20} color={colors.primary} />
              ) : (
                <Square size={20} color={colors.textSecondary} />
              )}
              <Text style={[styles.termsText, { color: colors.textPrimary }]}>
                I agree to the KH DataHub Community Guidelines, verify that any data I contribute is open or appropriately cited, and accept the Terms of Use.
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.primary }]}
            onPress={handleComplete}
            disabled={isSubmitting}
            activeOpacity={0.8}>
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>Finish Profile Setup</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    gap: 18,
    marginBottom: 24,
  },
  inputGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    gap: 10,
  },
  bioWrapper: {
    height: 84,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  bioIcon: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  bioInput: {
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 11,
    marginTop: 2,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 6,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
