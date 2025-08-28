import { Platform } from 'react-native';

export const PREVIEW_API_BASE = Platform.select({
  web: 'http://localhost:4000',   // ← web must call your server origin
  ios: 'http://localhost:4000',
  android: 'http://10.0.2.2:4000',
  default: 'http://localhost:4000',
}) as string;
