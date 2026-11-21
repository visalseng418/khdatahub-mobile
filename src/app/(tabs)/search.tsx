import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, useColorScheme } from 'react-native';
import { Search } from 'lucide-react-native';

export default function SearchTabPlaceholder() {
  const isDark = useColorScheme() === 'dark';
  const colors = {
    bg: isDark ? '#0F172A' : '#F8FAFC',
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.centerContent}>
        <Search size={40} color="#2563EB" />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Search Cambodian Data</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Instant Trie autocomplete and multi-facet filtering.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
});
