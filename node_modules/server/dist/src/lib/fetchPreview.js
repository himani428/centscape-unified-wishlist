"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchPreview = fetchPreview;
const node_fetch_1 = __importDefault(require("node-fetch"));
const ssrfGuard_1 = require("./ssrfGuard");
const parsers = __importStar(require("./parsers"));
const cheerio = __importStar(require("cheerio"));
const url_1 = require("url");
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 512 * 1024;
const USER_AGENT = 'CentscapePreviewBot/1.0 (+https://centscape.example)';
function fetchWithTimeout(url, timeout) {
    const controller = new global.AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    return { controller, id };
}
async function fetchPreview(rawUrl, rawHtml) {
    let url;
    try {
        url = new url_1.URL(rawUrl);
    }
    catch {
        throw { status: 400, message: 'Invalid URL' };
    }
    await (0, ssrfGuard_1.ensurePublicHostname)(url.hostname);
    if (rawHtml && typeof rawHtml === 'string') {
        return parseHtml(rawHtml, url.href);
    }
    const opts = {
        redirect: 'follow',
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
        follow: MAX_REDIRECTS,
        timeout: TIMEOUT_MS,
    };
    const { controller, id } = fetchWithTimeout(url.href, TIMEOUT_MS);
    try {
        const resp = await (0, node_fetch_1.default)(url.href, {
            method: 'GET',
            headers: opts.headers,
            redirect: 'follow',
            signal: controller.signal,
        });
        clearTimeout(id);
        if (!resp.ok)
            throw { status: 400, message: `Could not fetch URL (status ${resp.status})` };
        const ct = resp.headers.get('content-type') || '';
        if (!ct.includes('text/html'))
            throw { status: 400, message: 'Content is not HTML' };
        const text = await resp.text();
        if (Buffer.byteLength(text, 'utf8') > MAX_HTML_BYTES)
            throw { status: 400, message: 'HTML too large' };
        return parseHtml(text, url.href);
    }
    catch (err) {
        if (err.name === 'AbortError')
            throw { status: 408, message: 'Request timed out' };
        throw err;
    }
}
function safeUrl(base, maybe) {
    if (!maybe)
        return null;
    try {
        return new url_1.URL(maybe, base).href;
    }
    catch {
        return null;
    }
}
function parseHtml(html, baseUrl) {
    const $ = cheerio.load(html);
    const og = parsers.extractOpenGraph($);
    if (og.title || og.image) {
        return {
            title: og.title || parsers.fallbackTitle($) || null,
            image: safeUrl(baseUrl, og.image) ||
                safeUrl(baseUrl, parsers.fallbackImages($)[0]) ||
                null,
            price: parsers.extractPriceFromHtml($) || null,
            currency: null,
            siteName: og.siteName || null,
            sourceUrl: baseUrl,
        };
    }
    const tt = parsers.extractTwitter($);
    if (tt.title || tt.image) {
        return {
            title: tt.title || parsers.fallbackTitle($) || null,
            image: safeUrl(baseUrl, tt.image) ||
                safeUrl(baseUrl, parsers.fallbackImages($)[0]) ||
                null,
            price: parsers.extractPriceFromHtml($) || null,
            currency: null,
            siteName: null,
            sourceUrl: baseUrl,
        };
    }
    const oembedLink = parsers.extractOEmbed($);
    if (oembedLink) {
        const candidate = safeUrl(baseUrl, oembedLink);
        return {
            title: parsers.fallbackTitle($) || null,
            image: candidatesFirstImage($, baseUrl),
            price: parsers.extractPriceFromHtml($) || null,
            currency: null,
            siteName: null,
            sourceUrl: baseUrl,
        };
    }
    return {
        title: parsers.fallbackTitle($) || null,
        image: safeUrl(baseUrl, parsers.fallbackImages($)[0]) || null,
        price: parsers.extractPriceFromHtml($) || null,
        currency: null,
        siteName: null,
        sourceUrl: baseUrl,
    };
}
function candidatesFirstImage($, baseUrl) {
    const imgs = parsers.fallbackImages($);
    return safeUrl(baseUrl, imgs[0]);
}
