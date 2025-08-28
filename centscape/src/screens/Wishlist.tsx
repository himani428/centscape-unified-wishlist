import React, { useEffect, useState } from 'react';
import { View, FlatList, Image, Text, StyleSheet, RefreshControl } from 'react-native';
import GlassCard from '../components/GlassCard';
import SectionHeader from '../components/SectionHeader';
import { getAllItems } from '../utils/storage';
import colors from '../theme/colors';

function domainOf(u?: string) {
  try {
    return u ? new URL(u).hostname.replace(/^www\./, '') : '';
  } catch {
    return '';
  }
}

function time(ts?: number) {
  return ts ? new Date(ts).toLocaleString() : '';
}

export default function Wishlist() {
  const [items, setItems] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const all = await getAllItems();
    setItems(all);
  }

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <View style={styles.container}>
      <SectionHeader title="My Wishlist" />
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => (
          <GlassCard style={styles.card}>
            <Image
              source={item.image ? { uri: item.image } : require('../../assets/images/placeholder.jpeg')}
              style={styles.thumb}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title || 'Untitled'}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {domainOf(item.sourceUrl)} • {time(item.createdAt)}
              </Text>
            </View>
            <Text style={styles.price}>
              {item.price != null && !Number.isNaN(Number(item.price))
                ? `$${Number(item.price).toFixed(2)}`
                : 'N/A'}
            </Text>
          </GlassCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.bg },
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, marginRight: 12, backgroundColor: '#fff' },
  title: { fontWeight: '700', color: colors.text },
  subtitle: { color: colors.subtext, fontSize: 12, marginTop: 4 },
  price: { fontWeight: '800', marginLeft: 12, color: colors.text },
});
