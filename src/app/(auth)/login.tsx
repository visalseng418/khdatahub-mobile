import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Haptics from 'expo-haptics';
import { LogIn, Sparkles, Database, ShieldCheck, ArrowRight } from 'lucide-react-native';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { API_BASE_URL } from '@/api/client';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const isDark = false;
  const { login, loginDemo, isAuthenticated, isInitialized, isLoading: isAuthLoading } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isInitialized && isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'khdatahub',
    path: 'auth/callback',
  });

  const handleGoogleSignIn = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setIsSubmitting(true);

      // On web (localhost:8081), redirect directly so backend sets the HttpOnly refresh_token cookie
      // and redirects back to CLIENT_URL (http://localhost:8081).
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.assign(`${API_BASE_URL}/auth/google`);
        return;
      }

      // Initiate Google OAuth redirect for native mobile
      const authUrl = `${API_BASE_URL}/auth/google?redirect_uri=${encodeURIComponent(
        redirectUri
      )}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

      if (result.type === 'success' && result.url) {
        const urlParams = new URL(result.url).searchParams;
        const accessToken = urlParams.get('accessToken');
        const refreshToken = urlParams.get('refreshToken') || undefined;

        if (accessToken) {
          // Exchange or fetch current user
          await useAuthStore.getState().setTokens(accessToken, refreshToken);
          const user = await authApi.getMe();
          await login({ user, accessToken, refreshToken });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

          const hasAgreed = user.termsAccepted ?? (user as any).hasAgreedToTerms;
          if (!hasAgreed || !user.username) {
            router.replace('/(auth)/onboarding' as any);
          } else {
            router.replace('/(tabs)' as any);
          }
          return;
        }
      }

      // If user cancelled or direct OAuth backend isn't linked to current dev simulator
      if (result.type !== 'dismiss') {
        Alert.alert(
          'OAuth Notice',
          'Could not complete Google Sign-in on this device. You can use Demo Reviewer Mode to test the full application.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Use Demo Account', onPress: handleDemoLogin },
          ]
        );
      }
    } catch (err: unknown) {
      console.warn('Google sign in error:', err);
      Alert.alert(
        'Sign In Note',
        'Direct OAuth redirection failed. You can sign in using Demo Reviewer Mode.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Use Demo Mode', onPress: handleDemoLogin },
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsSubmitting(true);
      await loginDemo();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/' as any);
    } catch {
      Alert.alert('Error', 'Failed to log in with demo account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExploreAsGuest = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/' as any);
  };

  const colors = {
    bg: isDark ? '#0F172A' : '#F8FAFC',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    border: isDark ? '#334155' : '#E2E8F0',
    primary: '#2563EB',
    primaryDark: '#1D4ED8',
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Brand Header */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Database size={36} color="#2563EB" />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>KH DataHub</Text>
          <View style={styles.taglineBadge}>
            <Text style={styles.taglineText}>🇰🇭 Open Data for Cambodia</Text>
          </View>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Discover, preview, download, and share Cambodian datasets. Kaggle, tailored for Cambodia.
          </Text>
        </View>

        {/* Feature Highlights */}
        <View style={[styles.featureCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.featureItem}>
            <Sparkles size={20} color="#2563EB" style={styles.featureIcon} />
            <Text style={[styles.featureText, { color: colors.textPrimary }]}>
              Two-way interactive data preview & statistics
            </Text>
          </View>
          <View style={styles.featureItem}>
            <ShieldCheck size={20} color="#16A34A" style={styles.featureIcon} />
            <Text style={[styles.featureText, { color: colors.textPrimary }]}>
              Verified Cambodian economic, census & agricultural data
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Database size={20} color="#9333EA" style={styles.featureIcon} />
            <Text style={[styles.featureText, { color: colors.textPrimary }]}>
              Direct Cloudflare R2 downloads with zero egress cost
            </Text>
          </View>
        </View>

        {/* Auth Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={handleGoogleSignIn}
            disabled={isSubmitting || isAuthLoading}
            activeOpacity={0.8}>
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <LogIn size={20} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoButton, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
            onPress={handleDemoLogin}
            disabled={isSubmitting || isAuthLoading}
            activeOpacity={0.8}>
            <Sparkles size={18} color="#2563EB" />
            <Text style={[styles.demoButtonText, { color: colors.textPrimary }]}>
              Sign In as Demo Reviewer
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.guestButton}
            onPress={handleExploreAsGuest}
            activeOpacity={0.7}>
            <Text style={[styles.guestButtonText, { color: colors.textSecondary }]}>
              Browse as Guest
            </Text>
            <ArrowRight size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Footer info */}
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          By continuing, you agree to the KH DataHub Community Guidelines and Open Data Terms of Use.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  taglineBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  taglineText: {
    color: '#3B82F6',
    fontWeight: '600',
    fontSize: 13,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  featureCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    gap: 14,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    marginTop: 1,
  },
  featureText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  actions: {
    gap: 12,
    marginBottom: 24,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  demoButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  guestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  guestButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 12,
  },
});
