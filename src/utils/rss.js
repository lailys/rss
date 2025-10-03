// src/utils/rss.js
import { XMLParser } from 'fast-xml-parser';
import { Readability } from '@mozilla/readability';
import DOMPurify from 'dompurify';

// ---- CORS helper (local dev) ----
const viaAllOrigins = (url) =>
  `https://corsproxy.io/?${encodeURIComponent(url)}`;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  removeNSPrefix: true,
});

const ENABLE_ARTICLE_CONTENT = true;
const ENABLE_ARTICLE_IMAGE   = true;
const ARTICLE_TIMEOUT_MS     = 9000;
const MAX_CONCURRENT_FETCHES = 4;

const contentCache = new Map();
const imageCache   = new Map();

// ---- concurrency gate ----
let inflight = 0;
const q = [];
async function withGate(fn) {
  if (inflight >= MAX_CONCURRENT_FETCHES) {
    await new Promise((res) => q.push(res));
  }
  inflight++;
  try { return await fn(); }
  finally {
    inflight--;
    const next = q.shift(); if (next) next();
  }
}
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

// ---- public API ----
export async function fetchFeed(url) {
  const res = await fetch(viaAllOrigins(url));
  if (!res.ok) throw new Error('Network error');
  const xml = await res.text();
  const json = parser.parse(xml);
  return await normalize(json, url);
}

// ---- normalize ----
async function normalize(json, feedUrl) {
  // RSS 2.0
  if (json?.rss?.channel) {
    const ch = json.rss.channel;
    const items = Array.isArray(ch.item) ? ch.item : [ch.item].filter(Boolean);
    return {
      title: ch.title,
      description: ch.description,
      link: ch.link,
      items: await Promise.all(items.map((x) => toItem(x))),
    };
  }
  // Atom
  if (json?.feed?.entry) {
    const items = Array.isArray(json.feed.entry) ? json.feed.entry : [json.feed.entry].filter(Boolean);
    const altLink = (Array.isArray(json.feed.link) ? json.feed.link.find(l => l.rel === 'alternate') : json.feed.link)?.href;
    return {
      title: json.feed.title?.['#text'] || json.feed.title,
      description: json.feed.subtitle?.['#text'] || json.feed.subtitle,
      link: altLink,
      items: await Promise.all(items.map((e) => toAtomItem(e))),
    };
  }
  return { title: feedUrl, description: '', link: feedUrl, items: [] };
}

// ---- utils ----
function decodeEntities(str = '') {
  const el = document.createElement('textarea');
  el.innerHTML = str;
  return el.value;
}
function stripText(html = '') {
  const d = new DOMParser().parseFromString(html, 'text/html');
  return (d.body.textContent || '').trim();
}
function absolutize(u, base) {
  try {
    if (!u) return null;
    if (u.startsWith('//')) return `https:${u}`;
    return new URL(u, base).toString();
  } catch { return u; }
}
function pickFromSrcset(srcset = '') {
  // pick last (often highest res)
  const parts = srcset.split(',').map(s => s.trim().split(' ')[0]).filter(Boolean);
  return parts.pop() || null;
}

// Extract first plausible image from HTML content, covering lazy + picture + amp cases
function extractImageFromHtml(html = '', baseUrl = '') {
  // <picture><source srcset="...">
  const mSource = html.match(/<source[^>]+srcset=["']([^"']+)["'][^>]*>/i);
  if (mSource) {
    const cand = pickFromSrcset(mSource[1]);
    if (cand) return absolutize(cand, baseUrl);
  }
  // <img srcset="...">
  const mSrcset = html.match(/<img[^>]+srcset=["']([^"']+)["'][^>]*>/i);
  if (mSrcset) {
    const cand = pickFromSrcset(mSrcset[1]);
    if (cand) return absolutize(cand, baseUrl);
  }
  // <img data-lazy-src|data-src|data-original="...">
  const lazyAttrs = ['data-lazy-src', 'data-src', 'data-original', 'data-hires', 'data-image'];
  for (const a of lazyAttrs) {
    const re = new RegExp(`<img[^>]+${a}=["']([^"']+)["'][^>]*>`, 'i');
    const m = html.match(re);
    if (m) return absolutize(m[1], baseUrl);
  }
  // plain <img src="...">
  const mImg = html.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  if (mImg) return absolutize(mImg[1], baseUrl);
  // <amp-img src / srcset>
  const mAmpSet = html.match(/<amp-img[^>]+srcset=["']([^"']+)["'][^>]*>/i);
  if (mAmpSet) {
    const cand = pickFromSrcset(mAmpSet[1]);
    if (cand) return absolutize(cand, baseUrl);
  }
  const mAmp = html.match(/<amp-img[^>]+src=["']([^"']+)["'][^>]*>/i);
  if (mAmp) return absolutize(mAmp[1], baseUrl);

  // <figure> ... <img ...>
  const mFig = html.match(/<figure[\s\S]*?<img[^>]+src=["']([^"']+)["'][^>]*>[\s\S]*?<\/figure>/i);
  if (mFig) return absolutize(mFig[1], baseUrl);

  return null;
}

// Try to pull from RSS media fields commonly used by WordPress/TechCrunch
function extractImageFromRssItemFields(x) {
  // TechCrunch/WordPress: media:content often has multiple sizes
  const mc = x['media:content'];
  if (Array.isArray(mc)) {
    // Sort by dimensions to get largest image
    const sorted = mc
      .filter(m => m?.url)
      .sort((a, b) => {
        const aSize = (parseInt(a.width) || 0) * (parseInt(a.height) || 0);
        const bSize = (parseInt(b.width) || 0) * (parseInt(b.height) || 0);
        return bSize - aSize;
      });
    if (sorted.length > 0) return sorted[0].url;
  } else if (mc?.url) return mc.url;

  // media:thumbnail
  const mt = x['media:thumbnail'];
  if (Array.isArray(mt)) {
    const sorted = mt
      .filter(m => m?.url)
      .sort((a, b) => {
        const aSize = (parseInt(a.width) || 0) * (parseInt(a.height) || 0);
        const bSize = (parseInt(b.width) || 0) * (parseInt(b.height) || 0);
        return bSize - aSize;
      });
    if (sorted.length > 0) return sorted[0].url;
  } else if (mt?.url) return mt.url;

  // media:group (nested structure)
  const mg = x['media:group'];
  if (mg?.['media:content']) {
    if (Array.isArray(mg['media:content'])) {
      const sorted = mg['media:content']
        .filter(m => m?.url)
        .sort((a, b) => {
          const aSize = (parseInt(a.width) || 0) * (parseInt(a.height) || 0);
          const bSize = (parseInt(b.width) || 0) * (parseInt(b.height) || 0);
          return bSize - aSize;
        });
      if (sorted.length > 0) return sorted[0].url;
    } else if (mg['media:content']?.url) {
      return mg['media:content'].url;
    }
  }

  // itunes:image
  if (x['itunes:image']?.href) return x['itunes:image'].href;

  // enclosure (prefer image types)
  const enc = x.enclosure;
  const looksImage = (e) =>
    e?.url && (!e.type || /^image\//i.test(e.type) || /\.(jpe?g|png|gif|webp|avif)$/i.test(e.url));
  if (Array.isArray(enc)) {
    const e = enc.find(looksImage);
    if (e) return e.url;
  } else if (looksImage(enc)) {
    return enc.url;
  }

  return null;
}

// ---- mappers ----
async function toItem(x) {
  const guid = x.guid?.['#text'] || x.guid || x.link;
  const baseUrl = x.link || '';

  // Prefer RSS content if present
  const contentSnippet = x['content:encoded'] || x.description || '';

  // 1) Try RSS fields that often carry the hero image (TechCrunch uses this)
  let img = extractImageFromRssItemFields(x);
  
  // 2) Try inline HTML inside item (content:encoded/description) incl. picture/srcset/lazy
  if (!img) img = extractImageFromHtml(contentSnippet, baseUrl);

  // Full content fetch (if feed snippet is short or missing)
  let contentHtml = contentSnippet;
  if (ENABLE_ARTICLE_CONTENT) {
    const needs = !x['content:encoded'] || stripText(contentSnippet).length < 280;
    if (needs && x.link) {
      const full = await getArticleContent(x.link);
      if (full) contentHtml = full;
    }
  }

  // 3) Article page scrape for og:image (fallback for TechCrunch)
  if (ENABLE_ARTICLE_IMAGE && !img && x.link) {
    img = await getArticleImage(x.link);
  }

  return {
    id: guid,
    guid,
    title: decodeEntities(x.title || ''),
    link: x.link,
    pubDate: x.pubDate || x.published,
    author: decodeEntities(x['dc:creator'] || x.author || ''),
    content: contentHtml,
    summary: x.description,
    image: img ? absolutize(img, baseUrl) : '',
  };
}

async function toAtomItem(e) {
  const link = (Array.isArray(e.link) ? e.link.find(l => l.rel === 'alternate') : e.link)?.href || e.link?.href || e.link;
  const baseUrl = link || '';
  const contentSnippet =
    (typeof e.content === 'string' ? e.content : e.content?.['#text']) ||
    e.summary?.['#text'] || e.summary || '';

  // Try image from links (image/* or enclosure) or inline HTML
  let img =
    (Array.isArray(e.link) ? e.link.find(l => l.type?.startsWith('image/'))?.href : null) ||
    extractImageFromHtml(contentSnippet, baseUrl);

  let contentHtml = contentSnippet;
  if (ENABLE_ARTICLE_CONTENT && link) {
    const needs = !e.content || stripText(contentSnippet).length < 280;
    if (needs) {
      const full = await getArticleContent(link);
      if (full) contentHtml = full;
    }
  }
  if (ENABLE_ARTICLE_IMAGE && !img && link) {
    img = await getArticleImage(link);
  }

  const authorName = (typeof e.author === 'object' ? e.author?.name : e.author) || '';

  return {
    id: e.id || link,
    guid: e.id || link,
    title: decodeEntities(e.title?.['#text'] || e.title || ''),
    link,
    pubDate: e.published || e.updated,
    author: decodeEntities(authorName),
    content: contentHtml,
    summary: e.summary?.['#text'] || e.summary,
    image: img ? absolutize(img, baseUrl) : '',
  };
}

// ---- full article content ----
async function getArticleContent(articleUrl) {
  if (contentCache.has(articleUrl)) return contentCache.get(articleUrl);
  const fetchHtml = async () => {
    const res = await fetch(viaAllOrigins(articleUrl), { redirect: 'follow' });
    if (!res.ok) throw new Error('article fetch failed');
    return await res.text();
  };
  let html = '';
  try { html = await Promise.race([withGate(fetchHtml), timeout(ARTICLE_TIMEOUT_MS)]); }
  catch { contentCache.set(articleUrl, null); return null; }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const article = new Readability(doc).parse();
  if (!article?.content) { contentCache.set(articleUrl, null); return null; }

  const clean = DOMPurify.sanitize(article.content, {
    USE_PROFILES: { html: true },
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  });
  contentCache.set(articleUrl, clean);
  return clean;
}

// ---- article image (more OG variants) ----
async function getArticleImage(articleUrl) {
  if (imageCache.has(articleUrl)) return imageCache.get(articleUrl);

  const fetchHtml = async () => {
    const res = await fetch(viaAllOrigins(articleUrl), { redirect: 'follow' });
    if (!res.ok) throw new Error('article fetch failed');
    return await res.text();
  };
  let html = '';
  try { html = await Promise.race([withGate(fetchHtml), timeout(ARTICLE_TIMEOUT_MS)]); }
  catch { imageCache.set(articleUrl, null); return null; }

  const doc = new DOMParser().parseFromString(html, 'text/html');

  // TechCrunch/WordPress usually have one of these meta tags
  const metaSelectors = [
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image:url"]',
    'meta[property="og:image"]',
    'meta[name="og:image"]',
    'meta[name="twitter:image:src"]',
    'meta[name="twitter:image"]',
    'meta[property="twitter:image"]',
  ];
  for (const sel of metaSelectors) {
    const c = doc.querySelector(sel)?.content || doc.querySelector(sel)?.getAttribute('content');
    if (c) {
      const abs = absolutize(c, articleUrl);
      imageCache.set(articleUrl, abs);
      return abs;
    }
  }

  // <link rel="image_src" href="...">
  const linkSel = ['link[rel="image_src"]', 'link[rel="thumbnail"]'];
  for (const sel of linkSel) {
    const href = doc.querySelector(sel)?.getAttribute('href');
    if (href) {
      const abs = absolutize(href, articleUrl);
      imageCache.set(articleUrl, abs);
      return abs;
    }
  }

  // <picture><source srcset=...>
  const source = doc.querySelector('picture source[srcset]')?.getAttribute('srcset');
  if (source) {
    const pick = pickFromSrcset(source);
    const abs = absolutize(pick, articleUrl);
    imageCache.set(articleUrl, abs);
    return abs;
  }

  // <img srcset=...> or <img src=...>
  const imgSet = doc.querySelector('img[srcset]')?.getAttribute('srcset');
  if (imgSet) {
    const pick = pickFromSrcset(imgSet);
    const abs = absolutize(pick, articleUrl);
    imageCache.set(articleUrl, abs);
    return abs;
  }
  const img = doc.querySelector('img[src]')?.getAttribute('src');
  if (img) {
    const abs = absolutize(img, articleUrl);
    imageCache.set(articleUrl, abs);
    return abs;
  }

  imageCache.set(articleUrl, null);
  return null;
}