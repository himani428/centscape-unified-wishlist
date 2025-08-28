// /app/src/screens/History.tsx
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import colors from '../theme/colors';
import SectionHeader from '../components/SectionHeader';
import GlassCard from '../components/GlassCard';
import { useFocusEffect } from '@react-navigation/native';
import { getAllItems } from '../utils/storage';
import { formatCurrency } from '../utils/format';

function formatTime(ts: number) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return '';
  }
}

export default function History() {
  const [items, setItems] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        const arr = await getAllItems();
        const sorted = [...arr].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        if (mounted) setItems(sorted);
      })();
      return () => { mounted = false; };
    }, [])
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.mint, '#FFFFFF']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={styles.headerWrapper}>
        <SectionHeader title="History" />
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 20 }}
        ListEmptyComponent={
          <GlassCard>
            <Text style={{ color: colors.subtext }}>
              No history yet. Add items to your wishlist to see them here.
            </Text>
          </GlassCard>
        }
        renderItem={({ item }) => (
          <GlassCard style={{ marginBottom: 12 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>{item.title || 'Untitled'}</Text>
                <Text style={styles.sub} numberOfLines={1}>{item.sourceUrl || ''}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.price}>{formatCurrency(Number(item.price) || 0)}</Text>
                <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
              </View>
            </View>
          </GlassCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  headerWrapper: { paddingTop: 20, paddingHorizontal: 20 }, // ✅ added spacing
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.subtext, marginTop: 2, maxWidth: 200 },
  price: { fontWeight: '900', color: colors.text },
  time: { fontSize: 12, color: colors.subtext, marginTop: 4 },
});
