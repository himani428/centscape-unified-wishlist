import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Lottie from 'lottie-react';
import colors from '../theme/colors';
import GlassCard from '../components/GlassCard';
import AnimatedProgressBar from '../components/AnimatedProgressBar';
import SectionHeader from '../components/SectionHeader';
import FloatingAddButton from '../components/FloatingAddButton';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { RootTabParamList } from '../navigation/BottomTabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { formatCurrency } from '../utils/format';
import { getAllItems, sumAllPrices } from '../utils/storage';

const GOAL = 499.99;

export default function Dashboard() {
  const nav = useNavigation<NativeStackNavigationProp<RootTabParamList>>();
  const [saved, setSaved] = useState(0);
  const [wishlist, setWishlist] = useState<any[]>([]);

  // Load data on focus
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        const [sum, items] = await Promise.all([sumAllPrices(), getAllItems()]);
        if (!mounted) return;
        setSaved(Number(sum.toFixed(2)));
        setWishlist(items);
      })();
      return () => {
        mounted = false;
      };
    }, [])
  );

  const remaining = GOAL - saved;
  const progress = Math.min(Math.max(saved / GOAL, 0), 1);
  const daysLeft = useMemo(() => 58, []);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.mint, '#FFFFFF']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <ScrollView contentContainerStyle={styles.scroll} bounces showsVerticalScrollIndicator={false}>
        <SectionHeader title="My Dashboard" />

        {/* Savings Card */}
        <GlassCard style={{ marginBottom: 18 }}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subtitle}>Your progress</Text>
              <Text style={styles.title}>
                You have saved{' '}
                <Text style={{ color: colors.accent, fontWeight: '900' }}>
                  {formatCurrency(saved)}
                </Text>
              </Text>
            </View>
            <Lottie
              animationData={require('../../assets/lottie/piggy.json')}
              loop
              autoplay
              style={{ width: 92, height: 92 }}
            />
          </View>

          <View style={{ marginTop: 14 }}>
            <AnimatedProgressBar progress={progress} />
            <View style={styles.goalRow}>
              <Text style={styles.goalText}>Goal {formatCurrency(GOAL)}</Text>
              <View style={styles.pill}>
                <Text style={styles.pillText}>{formatCurrency(remaining)} to go</Text>
              </View>
            </View>
          </View>
        </GlassCard>

        {/* Wishlist Preview — dynamic only */}
        <SectionHeader title="My Wishlist" />
        <View style={{ gap: 12 }}>
          {wishlist.length === 0 ? (
            <GlassCard>
              <Text style={{ color: colors.subtext }}>
                Your wishlist is empty. Tap the + button to add your first item!
              </Text>
            </GlassCard>
          ) : (
            wishlist.slice(0, 3).map((item: any) => (
              <WishlistPreviewItem
                key={item.id}
                title={item.title || 'Untitled'}
                subtitle={item.sourceUrl || ''}
                price={Number(item.price) || 0}
                image={
                  item.image
                    ? { uri: item.image }
                    : require('../../assets/images/placeholder.jpeg')
                }
              />
            ))
          )}
        </View>

        {/* Motivation */}
        <GlassCard style={{ marginTop: 18, marginBottom: 92 }}>
          <Text style={styles.motivation}>
            Keep going! According to your spending habits, you will reach your goal in{' '}
            <Text style={styles.days}>{daysLeft} days</Text>.
          </Text>
        </GlassCard>
      </ScrollView>

      <FloatingAddButton
        onPress={() => nav.navigate('Add')}
        accessibilityLabel="Add items to your Centscape wishlist"
      />
    </View>
  );
}

function WishlistPreviewItem({
  title,
  subtitle,
  price,
  image,
}: {
  title: string;
  subtitle: string;
  price: number;
  image: any;
}) {
  return (
    <GlassCard>
      <View style={styles.itemRow}>
        <Image source={image} style={styles.thumb} resizeMode="cover" />
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>{title}</Text>
          <Text style={styles.itemSub} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <Text style={styles.price}>{formatCurrency(price)}</Text>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subtitle: { color: colors.subtext, marginBottom: 4 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  goalRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalText: { color: colors.subtext, fontWeight: '600' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.text,
    borderRadius: 16,
  },
  pillText: { color: 'white', fontWeight: '700' },
  motivation: { fontSize: 16, color: colors.text, lineHeight: 22 },
  days: { color: colors.accentDark, fontWeight: '900' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#fff' },
  itemTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  itemSub: { color: colors.subtext, marginTop: 2, fontSize: 12 },
  price: { fontWeight: '900', color: colors.text },
});
