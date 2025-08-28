import { URL } from 'react-native-url-polyfill' // optional; in RN URL is available

export function normalizeUrl(raw: string) {
  try {
    const u = new URL(raw);
    // strip UTM params and common tracking
    const paramsToRemove = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'];
    for (const p of paramsToRemove) u.searchParams.delete(p);
    // lowercase host
    u.hostname = u.hostname.toLowerCase();
    // remove fragment
    u.hash = '';
    // standardize trailing slash
    if (u.pathname.endsWith('/')) u.pathname = u.pathname.replace(/\/+$/, '');
    return u.toString();
  } catch (e) {
    return raw;
  }
}
