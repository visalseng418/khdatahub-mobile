import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, useColorScheme, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { User, LogIn, LogOut } from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';

export default function ProfileTabPlaceholder() {
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const { user, isAuthenticated, logout } = useAuthStore();

  const colors = {
    bg: isDark ? '#0F172A' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    border: isDark ? '#334155' : '#E2E8F0',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.content}>
        <View style={[styles.profileCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.avatarCircle}>
            <User size={32} color="#2563EB" />
          </View>
          <Text style={[styles.name, { color: colors.textPrimary }]}>
            {isAuthenticated ? user?.name : 'Guest Explorer'}
          </Text>
          <Text style={[styles.username, { color: colors.textSecondary }]}>
            {isAuthenticated ? `@${user?.username}` : 'Not signed in'}
          </Text>

          {isAuthenticated ? (
            <TouchableOpacity
              style={[styles.button, styles.logoutButton]}
              onPress={() => logout()}
              activeOpacity={0.8}>
              <LogOut size={16} color="#DC2626" />
              <Text style={styles.logoutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.button, styles.loginButton]}
              onPress={() => router.push('/(auth)/login' as any)}
              activeOpacity={0.8}>
              <LogIn size={16} color="#FFFFFF" />
              <Text style={styles.loginButtonText}>Sign In / Register</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  profileCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
  },
  username: {
    fontSize: 13,
    marginBottom: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 8,
  },
  loginButton: {
    backgroundColor: '#2563EB',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  logoutButton: {
    backgroundColor: '#FEE2E2',
  },
  logoutButtonText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 14,
  },
});
