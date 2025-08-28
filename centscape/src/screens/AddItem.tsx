import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, ActivityIndicator, Image, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import colors from '../theme/colors';
import SectionHeader from '../components/SectionHeader';
import GlassCard from '../components/GlassCard';
import { getPreview } from '../api/preview';
import { addItemFromPreview } from '../utils/storage';
import { formatCurrency } from '../utils/format';
import { useRoute } from '@react-navigation/native';
import * as Linking from 'expo-linking';

export default function AddItem() {
  const route = useRoute<any>();

  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // 🔗 Helper: run fetch using an explicit URL (avoids setState race)
  async function fetchPreviewFor(u: string) {
    const trimmed = (u || '').trim();
    if (!trimmed) return;
    try {
      setError(null);
      setPreview(null);
      setLoading(true);
      const res = await getPreview(trimmed);
      setPreview(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch preview');
    } finally {
      setLoading(false);
    }
  }

  async function onFetch() {
    await fetchPreviewFor(url);
  }

  async function onAdd() {
    if (!preview) return;
    try {
      await addItemFromPreview(preview);
      Alert.alert('Added', 'Item added to your wishlist.');
      setPreview(null);
      setUrl('');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not save item.');
    }
  }

  // 🔗 Parse deep link / web query ?url=...
  const incomingURL = Linking.useURL();
  const deeplinkParam = useMemo(() => {
    // Priority 1: route params (React Navigation)
    if (route?.params?.url && typeof route.params.url === 'string') {
      return route.params.url as string;
    }
    // Priority 2: raw incoming URL (web or native deep link)
    if (incomingURL) {
      const parsed = Linking.parse(incomingURL);
      const u = parsed?.queryParams?.url;
      if (typeof u === 'string') return u;
    }
    return null;
  }, [route?.params?.url, incomingURL]);

  // Prefill + auto-fetch when a url param arrives
  useEffect(() => {
    if (deeplinkParam) {
      setUrl(deeplinkParam);
      // Call fetch explicitly with value to avoid awaiting setState
      fetchPreviewFor(deeplinkParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deeplinkParam]);

  const displayPrice =
    preview?.price
      ? formatCurrency(Number(String(preview.price).replace(/[^\d.]/g, '')))
      : 'N/A';

  const imageSource =
    preview?.image
      ? { uri: preview.image }
      : require('../../assets/images/placeholder.jpeg');

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.mint, '#FFFFFF']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SectionHeader title="Add to Wishlist" />
          <GlassCard>
            <Text style={styles.label}>Paste a product URL</Text>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="https://example.com/product/123"
              placeholderTextColor={colors.subtext}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              accessibilityLabel="Product URL input"
            />
            <TouchableOpacity style={styles.button} onPress={onFetch} accessibilityLabel="Fetch preview">
              <Text style={styles.buttonText}>Fetch preview</Text>
            </TouchableOpacity>
            {!!error && <Text style={styles.error}>{error}</Text>}
          </GlassCard>

          {loading && (
            <GlassCard style={{ marginTop: 16 }}>
              <View style={styles.center}>
                <ActivityIndicator />
                <Text style={{ marginTop: 8, color: colors.subtext }}>Fetching preview…</Text>
              </View>
            </GlassCard>
          )}

          {preview && !loading && (
            <GlassCard style={{ marginTop: 16 }}>
              <View style={styles.row}>
                <Image source={imageSource} style={styles.thumb} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {preview.title || 'Untitled'}
                  </Text>
                  <Text style={styles.sub} numberOfLines={1}>
                    {preview.sourceUrl}
                  </Text>
                </View>
                <Text style={styles.price}>{displayPrice}</Text>
              </View>

              <TouchableOpacity style={[styles.button, { marginTop: 14 }]} onPress={onAdd} accessibilityLabel="Add item to wishlist">
                <Text style={styles.buttonText}>Add to Wishlist</Text>
              </TouchableOpacity>
            </GlassCard>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  label: { color: colors.subtext, marginBottom: 8, fontWeight: '600' },
  input: {
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  button: {
    marginTop: 12,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: 'white', fontWeight: '800' },
  error: { color: '#b00020', marginTop: 8, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#fff' },
  title: { fontSize: 16, color: colors.text, fontWeight: '700' },
  sub: { color: colors.subtext, fontSize: 12, marginTop: 2 },
  price: { fontWeight: '900', color: colors.text },
});
