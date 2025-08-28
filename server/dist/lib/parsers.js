"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractOpenGraph = extractOpenGraph;
exports.extractTwitter = extractTwitter;
exports.extractOEmbed = extractOEmbed;
exports.fallbackTitle = fallbackTitle;
exports.fallbackImages = fallbackImages;
exports.extractPriceFromHtml = extractPriceFromHtml;
// Open Graph
function extractOpenGraph($) {
    const ogTitle = $('meta[property="og:title"]').attr('content') ||
        $('meta[name="og:title"]').attr('content');
    const ogImage = $('meta[property="og:image"]').attr('content') ||
        $('meta[name="og:image:url"]').attr('content');
    const siteName = $('meta[property="og:site_name"]').attr('content') || null;
    return { title: ogTitle, image: ogImage, siteName };
}
// Twitter
function extractTwitter($) {
    const ttTitle = $('meta[name="twitter:title"]').attr('content');
    const ttImage = $('meta[name="twitter:image"]').attr('content') ||
        $('meta[name="twitter:image:src"]').attr('content');
    return { title: ttTitle, image: ttImage };
}
// oEmbed
function extractOEmbed($) {
    const oembed = $('link[type="application/json+oembed"]').attr('href') ||
        $('link[type="text/json+oembed"]').attr('href');
    return oembed || null;
}
// fallback <title>
function fallbackTitle($) {
    return $('title').first().text() || null;
}
// fallback <img>
function fallbackImages($) {
    const imgs = [];
    $('img').each((i, el) => {
        const src = $(el).attr('src') ||
            $(el).attr('data-src') ||
            $(el).attr('data-lazy-src');
        if (src)
            imgs.push(src);
    });
    return imgs;
}
// naive price extraction
function extractPriceFromHtml($) {
    const body = $.text();
    const match = body.match(/([$€£]\s?\d{1,3}(?:[.,]\d{2})?)/);
    if (match)
        return match[1];
    const priceAttr = $('[class*="price"], [id*="price"]').first().text().trim();
    if (priceAttr)
        return priceAttr;
    return null;
}
