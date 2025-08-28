// /app/src/utils/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nanoid } from 'nanoid/non-secure';

export type WishlistItem = {
  id: string;
  title: string;
  price?: number;
  image?: string;
  sourceUrl?: string;
  createdAt: number;
  normalizedUrl?: string;
};

const KEY = 'centscape:wishlist:v2';

// Normalize URL for de-dup
export function normalizeUrl(raw: string) {
  try {
    const u = new URL(raw);
    u.hash = '';
    u.host = u.host.toLowerCase();
    const params = new URLSearchParams(u.search);
    [...params.keys()].forEach((k) => {
      if (/^utm_|^fbclid$|^gclid$|^igshid$|^srsltid$/i.test(k)) params.delete(k);
    });
    u.search = params.toString() ? `?${params.toString()}` : '';
    return u.toString();
  } catch {
    return raw;
  }
}

export async function getAllItems(): Promise<WishlistItem[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as WishlistItem[];
    // migration guard → ensure normalizedUrl exists
    return arr.map((it) => ({
      ...it,
      normalizedUrl: it.normalizedUrl ?? (it.sourceUrl ? normalizeUrl(it.sourceUrl) : undefined),
    }));
  } catch {
    return [];
  }
}

export async function addItemFromPreview(preview: {
  title: string | null;
  image: string | null;
  price: string | null;
  currency: string | null;
  siteName: string | null;
  sourceUrl: string;
}) {
  const normalized = normalizeUrl(preview.sourceUrl);
  const current = await getAllItems();

  // de-dup by normalizedUrl
  if (current.some((it) => it.normalizedUrl === normalized)) return;

  const priceNum = preview.price ? Number(String(preview.price).replace(/[^\d.]/g, '')) : undefined;

  const item: WishlistItem = {
    id: nanoid(),
    title: preview.title || 'Untitled',
    price: isFinite(Number(priceNum)) ? Number(priceNum) : undefined,
    image: preview.image || undefined,
    sourceUrl: preview.sourceUrl,
    normalizedUrl: normalized,
    createdAt: Date.now(),
  };

  const next = [...current, item];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export async function removeItem(id: string) {
  const all = await getAllItems();
  const next = all.filter((x) => x.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export async function clearAll() {
  await AsyncStorage.removeItem(KEY);
}

export async function sumAllPrices(): Promise<number> {
  const items = await getAllItems();
  return items.reduce((s, it) => s + (Number(it.price) || 0), 0);
}
