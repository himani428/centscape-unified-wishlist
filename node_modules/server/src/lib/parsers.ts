import * as cheerio from 'cheerio';

// ---------- Meta extractors ----------

export function extractOpenGraph($: cheerio.CheerioAPI) {
  const ogTitle =
    $('meta[property="og:title"]').attr('content') ||
    $('meta[name="og:title"]').attr('content');
  const ogImage =
    $('meta[property="og:image"]').attr('content') ||
    $('meta[name="og:image:url"]').attr('content');
  const siteName = $('meta[property="og:site_name"]').attr('content') || null;
  return { title: ogTitle, image: ogImage, siteName };
}

export function extractTwitter($: cheerio.CheerioAPI) {
  const ttTitle = $('meta[name="twitter:title"]').attr('content');
  const ttImage =
    $('meta[name="twitter:image"]').attr('content') ||
    $('meta[name="twitter:image:src"]').attr('content');
  return { title: ttTitle, image: ttImage };
}

export function extractOEmbed($: cheerio.CheerioAPI) {
  const oembed =
    $('link[type="application/json+oembed"]').attr('href') ||
    $('link[type="text/json+oembed"]').attr('href');
  return oembed || null;
}

export function fallbackTitle($: cheerio.CheerioAPI) {
  const t = $('title').first().text();
  return t ? t.trim() : null;
}

export function fallbackImages($: cheerio.CheerioAPI) {
  const imgs: string[] = [];
  $('img').each((_, el) => {
    const src =
      $(el).attr('src') ||
      $(el).attr('data-src') ||
      $(el).attr('data-lazy-src') ||
      $(el).attr('data-original');
    if (src) imgs.push(src);
  });
  const linkImg = $('link[rel="image_src"]').attr('href');
  if (linkImg) imgs.unshift(linkImg);
  return imgs;
}

// ---------- Price + currency (robust with scoring & host hints) ----------

const SYMBOL_TO_CC: Record<string, string> = {
  '₹': 'INR',
  'rs': 'INR',
  '$': 'USD',
  '€': 'EUR',
  '£': 'GBP',
};

function normNum(n: string) {
  return n.replace(/[, ]/g, '');
}

function parsePriceFromText(txt: string): { value?: string; currency?: string } | null {
  const s = (txt || '').replace(/\s+/g, ' ').trim();
  if (!s) return null;

  // symbol before number
  const m1 = s.match(/(?<sym>₹|\$|€|£)\s*(?<num>\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+)/i);
  if (m1?.groups?.num) {
    const sym = m1.groups.sym;
    const cc = SYMBOL_TO_CC[sym.toLowerCase()] || SYMBOL_TO_CC[sym] || undefined;
    const num = normNum(m1.groups.num);
    return { value: num, currency: cc };
  }

  // code after number — "1999 INR"
  const m2 = s.match(/(?<num>\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+)\s*(?<code>INR|USD|EUR|GBP)/i);
  if (m2?.groups?.num) {
    const num = normNum(m2.groups.num);
    const code = m2.groups.code.toUpperCase();
    return { value: num, currency: code };
  }

  // code before number — "INR 1999"
  const m3 = s.match(/(?<code>INR|USD|EUR|GBP)\s*(?<num>\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+)/i);
  if (m3?.groups?.num) {
    const num = normNum(m3.groups.num);
    const code = m3.groups.code.toUpperCase();
    return { value: num, currency: code };
  }

  return null;
}

function textIndicatesINR($: cheerio.CheerioAPI) {
  const text = $.root().text();
  return /₹|INR/i.test(text);
}

function hostHintsINR(host?: string) {
  if (!host) return false;
  const h = host.toLowerCase();
  return h.endsWith('.in') || /bewakoof\.com|myntra\.com|ajio\.com|flipkart\.com|tatacliq\.com/i.test(h);
}

function plausibilityScore(valueStr?: string, currency?: string, prefersINR?: boolean) {
  if (!valueStr) return -1;
  const v = Number(valueStr);
  if (!isFinite(v)) return -1;

  // Basic plausibility: tiny USD values like 1-9 often are fees/badges; INR below 100 often not main price.
  if ((currency || '').toUpperCase() === 'INR') {
    if (v < 100) return 0; // too small for INR product price
    if (v >= 100 && v <= 100000) return 2;
    return 1;
  }
  if ((currency || '').toUpperCase() === 'USD') {
    if (prefersINR) return 0.5; // de-prioritize USD if page/host indicates INR
    if (v < 5) return 0.2;
    if (v >= 5 && v <= 2000) return 1.2;
    return 1.0;
  }
  // Unknown currency: if INR preferred and value looks like INR range, give decent score
  if (prefersINR && v >= 100 && v <= 100000) return 1.5;
  return 0.8;
}

function findPriceCurrencyInJsonLd(data: any): { price?: string; currency?: string } | null {
  if (!data) return null;

  const scan = (obj: any): { price?: string; currency?: string } | null => {
    if (!obj || typeof obj !== 'object') return null;

    // Offers (object or array)
    if (obj.offers) {
      const offers = Array.isArray(obj.offers) ? obj.offers : [obj.offers];
      for (const o of offers) {
        if (o) {
          const price = (o.price ?? o.lowPrice ?? o.highPrice);
          const currency = (o.priceCurrency || o.currency);
          if (price) return { price: String(price), currency: currency ? String(currency) : undefined };
        }
      }
    }

    if (obj.price || obj.priceCurrency) {
      return { price: obj.price ? String(obj.price) : undefined, currency: obj.priceCurrency ? String(obj.priceCurrency) : undefined };
    }

    if (Array.isArray(obj['@graph'])) {
      for (const g of obj['@graph']) {
        const r = scan(g);
        if (r?.price) return r;
      }
    }

    for (const k of Object.keys(obj)) {
      const v = obj[k];
      if (typeof v === 'object') {
        const r = scan(v);
        if (r?.price) return r;
      }
    }
    return null;
  };

  if (Array.isArray(data)) {
    for (const d of data) {
      const r = scan(d);
      if (r?.price) return r;
    }
    return null;
  }
  return scan(data);
}

// Host-specific selectors to try first (high confidence)
const HOST_SELECTORS: Record<string, string[]> = {
  'bewakoof.com': [
    '[itemprop="price"]',
    'meta[itemprop="price"]',
    '.finalPrice, .final-price, .selling-price, .price, .pdp-price, .discounted-price, [data-product-price], [data-price]'
  ],
  // Add more domains as needed...
};

export function extractPriceAndCurrency(
  $: cheerio.CheerioAPI,
  opts?: { host?: string }
): { price: string | null; currency: string | null } {
  const preferINR = textIndicatesINR($) || hostHintsINR(opts?.host);

  type Cand = { price?: string; currency?: string; score: number; src: string };
  const cands: Cand[] = [];

  // 0) OG product meta
  const ogPrice = $('meta[property="product:price:amount"]').attr('content') ||
                  $('meta[property="og:price:amount"]').attr('content');
  const ogCurr  = $('meta[property="product:price:currency"]').attr('content') ||
                  $('meta[property="og:price:currency"]').attr('content');
  if (ogPrice) {
    const cc = ogCurr ? ogCurr.toUpperCase() : (preferINR ? 'INR' : undefined);
    cands.push({ price: normNum(ogPrice), currency: cc, score: 4.5, src: 'og' });
  }

  // 1) Microdata meta
  const metaPrice = $('meta[itemprop="price"]').attr('content');
  const metaCurr  = $('meta[itemprop="priceCurrency"]').attr('content');
  if (metaPrice) {
    const cc = metaCurr ? metaCurr.toUpperCase() : (preferINR ? 'INR' : undefined);
    cands.push({ price: normNum(metaPrice), currency: cc, score: 4.2, src: 'itemprop' });
  }

  // 2) JSON-LD
  const ldNodes = $('script[type="application/ld+json"]');
  for (let i = 0; i < ldNodes.length; i++) {
    const raw = $(ldNodes[i]).contents().text();
    try {
      const data = JSON.parse(raw);
      const pc = findPriceCurrencyInJsonLd(data);
      if (pc?.price) {
        const cc = pc.currency ? pc.currency.toUpperCase() : (preferINR ? 'INR' : undefined);
        cands.push({ price: normNum(pc.price), currency: cc, score: 4.8, src: 'jsonld' });
      }
    } catch { /* ignore */ }
  }

  // 3) Host-specific selectors (high priority)
  const host = (opts?.host || '').toLowerCase();
  const hostSels = HOST_SELECTORS[host] || [];
  for (const sel of hostSels) {
    const el = $(sel).first();
    if (el && el.length) {
      const raw = (el.attr('content') || el.attr('data-price') || el.attr('data-product-price') || el.text() || '').trim();
      const parsed = parsePriceFromText(raw) || (/\d/.test(raw) ? { value: normNum(raw) } : null);
      if (parsed?.value) {
        const cc = parsed.currency ? parsed.currency.toUpperCase() : (preferINR ? 'INR' : undefined);
        cands.push({ price: parsed.value, currency: cc, score: 3.8, src: `host:${host}` });
      }
    }
  }

  // 4) Generic common selectors
  const generic = $(
    '[itemprop="price"], [data-price], [data-product-price], ' +
    '.price, .product-price, .final-price, .sale-price, .current-price, .selling-price, .price__current, .pdp-price, .discounted-price, .priceValue, #priceblock_ourprice, #priceblock_dealprice'
  ).first();
  if (generic && generic.length) {
    const raw = (generic.attr('content') || generic.attr('data-price') || generic.attr('data-product-price') || generic.text() || '').trim();
    const parsed = parsePriceFromText(raw) || (/\d/.test(raw) ? { value: normNum(raw) } : null);
    if (parsed?.value) {
      const cc = parsed.currency ? parsed.currency.toUpperCase() : (preferINR ? 'INR' : undefined);
      cands.push({ price: parsed.value, currency: cc, score: 3.2, src: 'generic' });
    }
  }

  // 5) Global text fallback (very low priority)
  if (cands.length === 0) {
    const bodyText = $.root().text();
    const parsed = parsePriceFromText(bodyText);
    if (parsed?.value) {
      const cc = parsed.currency ? parsed.currency.toUpperCase() : (preferINR ? 'INR' : undefined);
      cands.push({ price: parsed.value, currency: cc, score: 1.0, src: 'body' });
    }
  }

  if (cands.length === 0) return { price: null, currency: null };

  // Re-score by plausibility and INR preference
  const rescored = cands.map(c => {
    const base = c.score;
    const plaus = plausibilityScore(c.price, c.currency, preferINR);
    // small boost if explicitly INR on INR-preferred pages
    const inrBoost = preferINR && (c.currency || '').toUpperCase() === 'INR' ? 0.6 : 0;
    return { ...c, score: base + plaus + inrBoost };
  });

  // Prefer highest score; break ties by larger numeric (to avoid tiny $9 noise)
  rescored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const av = Number(a.price || 0);
    const bv = Number(b.price || 0);
    return bv - av;
  });

  const best = rescored[0];

  // If page prefers INR and best is USD with a very small value, try to find a decent INR candidate
  if (preferINR && (best.currency || '').toUpperCase() === 'USD' && Number(best.price || 0) < 50) {
    const inrAlt = rescored.find(c => (c.currency || '').toUpperCase() === 'INR' && Number(c.price || 0) >= 100);
    if (inrAlt) return { price: inrAlt.price || null, currency: 'INR' };
  }

  return { price: best.price || null, currency: best.currency || (preferINR ? 'INR' : null) };
}
