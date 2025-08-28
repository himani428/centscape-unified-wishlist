// src/utils/url.ts
import queryString from 'query-string';

export async function previewFromUrl(url:string) {
  // Client-side mock that returns minimal preview data.
  // Replace with server POST /preview call later.
  return new Promise((res)=>{
    setTimeout(()=>{
      try {
        const u = new URL(url);
        res({ title: 'Sample product from ' + u.hostname, image: null, price: null, source: u.hostname });
      } catch(e) {
        res({ title: url, image: null, price: null, source: 'unknown' });
      }
    }, 600);
  });
}

export function normalizeUrl(raw:string) {
  try {
    const u = new URL(raw);
    // strip UTM params
    const parsed = queryString.parse(u.search);
    const kept = Object.keys(parsed).filter(k => !k.toLowerCase().startsWith('utm')).reduce((acc: any, k)=>{ acc[k]=parsed[k]; return acc; }, {});
    const search = Object.keys(kept).length ? ('?' + queryString.stringify(kept)) : '';
    // lowercase host, remove fragment
    return `${u.protocol}//${u.hostname.toLowerCase()}${u.pathname}${search}`;
  } catch(e){ return raw; }
}
