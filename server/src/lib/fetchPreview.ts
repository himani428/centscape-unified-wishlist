import fetch from 'node-fetch';
import { ensurePublicHostname } from './ssrfGuard';
import * as parsers from './parsers';
import * as cheerio from 'cheerio';
import { URL } from 'url';
import puppeteer from 'puppeteer';

const TIMEOUT_MS = 5000;
const PUP_TIMEOUT_MS = 7000;
const MAX_HTML_BYTES = 512 * 1024;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0 Safari/537.36';

function fetchWithTimeout(url: string, timeout: number) {
  const controller = new (global as any).AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  return { controller, id };
}

export async function fetchPreview(rawUrl: string, rawHtml?: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw { status: 400, message: 'Invalid URL' };
  }

  await ensurePublicHostname(url.hostname);

  if (rawHtml && typeof rawHtml === 'string') {
    return parseHtml(rawHtml, url.href, url.hostname);
  }

  // 1) Static fetch
  try {
    const res = await staticFetchAndParse(url.href, url.hostname);
    if (isUseful(res)) return res;
  } catch { /* continue */ }

  // 2) Puppeteer fallback for JS/bot-protected sites
  if (shouldUsePuppeteer(url.hostname)) {
    try {
      const res = await puppeteerFetchAndParse(url.href, url.hostname);
      if (isUseful(res)) return res;
    } catch { /* continue */ }
  }

  return {
    title: null,
    image: null,
    price: null,
    currency: null,
    siteName: null,
    sourceUrl: url.href,
  };
}

async function staticFetchAndParse(href: string, host: string) {
  const { controller, id } = fetchWithTimeout(href, TIMEOUT_MS);
  try {
    const resp = await fetch(href, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    clearTimeout(id);

    if (!resp.ok) throw { status: 400, message: `Could not fetch URL (status ${resp.status})` };

    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html')) throw { status: 400, message: 'Content is not HTML' };

    const text = await resp.text();
    if (Buffer.byteLength(text, 'utf8') > MAX_HTML_BYTES) throw { status: 400, message: 'HTML too large' };

    return parseHtml(text, href, host);
  } catch (err: any) {
    if (err?.name === 'AbortError') throw { status: 408, message: 'Request timed out' };
    throw err;
  }
}

async function puppeteerFetchAndParse(href: string, host: string) {
  const browser = await puppeteer.launch({
    headless: true, // compatibility with your TS types
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent(USER_AGENT);

    await page.goto(href, { waitUntil: 'domcontentloaded', timeout: PUP_TIMEOUT_MS });

    try {
      await page.waitForNetworkIdle({ idleTime: 300, timeout: 1500 });
    } catch { /* ignore */ }

    const html = await page.content();
    if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) {
      throw { status: 400, message: 'HTML too large (rendered)' };
    }

    return parseHtml(html, href, host);
  } finally {
    await browser.close();
  }
}

function parseHtml(html: string, baseUrl: string, host: string) {
  const $ = cheerio.load(html);

  // 1) OG
  const og = parsers.extractOpenGraph($);
  if (og.title || og.image) {
    const pc = parsers.extractPriceAndCurrency($, { host });
    return {
      title: og.title || parsers.fallbackTitle($) || null,
      image:
        safeUrl(baseUrl, og.image) ||
        safeUrl(baseUrl, parsers.fallbackImages($)[0]) ||
        null,
      price: pc.price || null,
      currency: pc.currency || null,
      siteName: og.siteName || null,
      sourceUrl: baseUrl,
    };
  }

  // 2) Twitter
  const tt = parsers.extractTwitter($);
  if (tt.title || tt.image) {
    const pc = parsers.extractPriceAndCurrency($, { host });
    return {
      title: tt.title || parsers.fallbackTitle($) || null,
      image:
        safeUrl(baseUrl, tt.image) ||
        safeUrl(baseUrl, parsers.fallbackImages($)[0]) ||
        null,
      price: pc.price || null,
      currency: pc.currency || null,
      siteName: null,
      sourceUrl: baseUrl,
    };
  }

  // 3) oEmbed presence → fallback + price extractor
  const oembedLink = parsers.extractOEmbed($);
  if (oembedLink) {
    const pc = parsers.extractPriceAndCurrency($, { host });
    return {
      title: parsers.fallbackTitle($) || null,
      image: candidatesFirstImage($, baseUrl),
      price: pc.price || null,
      currency: pc.currency || null,
      siteName: null,
      sourceUrl: baseUrl,
    };
  }

  // 4) Pure fallback
  const pc = parsers.extractPriceAndCurrency($, { host });
  return {
    title: parsers.fallbackTitle($) || null,
    image: safeUrl(baseUrl, parsers.fallbackImages($)[0]) || null,
    price: pc.price || null,
    currency: pc.currency || null,
    siteName: null,
    sourceUrl: baseUrl,
  };
}

function candidatesFirstImage($: cheerio.CheerioAPI, baseUrl: string) {
  const imgs = parsers.fallbackImages($);
  return safeUrl(baseUrl, imgs[0]);
}

function safeUrl(base: string, maybe: string | undefined | null) {
  if (!maybe) return null;
  try {
    return new URL(maybe, base).href;
  } catch {
    return null;
  }
}

function shouldUsePuppeteer(hostname: string) {
  const h = hostname.toLowerCase();
  return (
    h.endsWith('zara.com') ||
    h.endsWith('hm.com') ||
    h.endsWith('www2.hm.com') ||
    h.endsWith('mango.com') ||
    h.endsWith('shein.com') ||
    h.endsWith('bewakoof.com')
  );
}

function isUseful(res: {
  title: string | null;
  image: string | null;
  price: string | null;
  currency: string | null;
  siteName: string | null;
  sourceUrl: string;
}) {
  return Boolean((res && (res.title || res.image)) && res.sourceUrl);
}
