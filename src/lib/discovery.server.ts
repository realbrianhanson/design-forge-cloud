import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { loadBriefings } from '@/lib/briefings';
import { spanishCoverage } from '@/lib/coverage';
import { eventPicks } from '@/lib/eventPicks';
import { overlaps } from '@/lib/eventTime';
import { loadTopics } from './topics';
import { loadGuides } from '@/lib/localGuides';
import { cleanStoryText, storyCategory } from '@/lib/storyPresentation';

const ORIGIN = 'https://904news.com';
const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
const pageSize = 1000;
const staticPaths = [
  '/', '/about', '/news', '/news/crime', '/crime', '/weather', '/weather/hurricane',
  '/businesses', '/neighborhoods', '/events', '/newsletter', '/guides', '/briefings',
];

function publicClient() {
  return createClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(10_000) }) },
  });
}

function escapeXml(value: string) {
  return value.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function pathFor(section: string, slug: string | null) {
  const part = slug?.trim();
  if (!part || part === '.' || part === '..' || /[/\\?#]/.test(part)) return null;
  const path = '/' + section + '/' + encodeURIComponent(part);
  return ORIGIN.length + path.length < 2048 ? path : null;
}

function timestamp(value?: string | null) {
  const ms = Date.parse(value || '');
  return Number.isFinite(ms) && ms <= Date.now() ? new Date(ms).toISOString() : null;
}

// Share a single anonymous read when crawlers request the same feed concurrently.
const inFlight = new Map<string, Promise<string>>();

async function responseFor(type: string, generate: () => Promise<string>) {
  try {
    let pending = inFlight.get(type);
    if (!pending) {
      pending = generate().finally(() => inFlight.delete(type));
      inFlight.set(type, pending);
    }
    const content = await pending;
    return new Response(declaration + content, { headers: {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'public, max-age=120, s-maxage=600, stale-while-revalidate=120, stale-if-error=86400',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    // A partial or empty index during an upstream outage would drop valid URLs.
    return new Response('Temporarily unavailable. Please try again later.', {
      status: 503,
      headers: { 'Retry-After': '120', 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown; count: number | null }>;

async function readAll<T>(page: (from: number, to: number) => Page<T>) {
  async function batch(from: number) {
    const { data, error, count } = await page(from, from + pageSize - 1);
    if (error || !data || count == null) throw error ?? new Error('Missing discovery data');
    return { data, count };
  }
  const { data: items, count } = await batch(0);
  const step = items.length || pageSize;
  for (let offset = step; offset < count; offset += 4 * step) {
    const pending: ReturnType<typeof batch>[] = [];
    for (let i = 0; i < 4 && offset + i * step < count; i++) pending.push(batch(offset + i * step));
    for (const result of await Promise.all(pending)) items.push(...result.data);
  }
  return items;
}

// Syndicated pages must add a summary, key facts and local context to earn a standard entry.
// The separate original-report branch must have a local author, its own body and no feed source.
const richReport = 'content_type.eq.aggregated,or(source_url.like."https://*",source_url.like."http://*"),enrichment_status.eq.complete,ai_summary.not.is.null,ai_summary.neq."",tldr_bullets.neq.{},local_impact.neq.{}';
const original = 'content_type.eq.original,author_id.not.is.null,content.not.is.null,content.neq."",rss_source_id.is.null,external_id.is.null,source_url.is.null,source_name.eq.904News';

async function buildSitemap() {
  const db = publicClient();
  const now = new Date();
  const since = now.toISOString();
  const [articles, events, businesses, areas, guides, briefings, topics] = await Promise.all([
    readAll((from, to) => db.from('articles')
      .select('slug,id,title,content_type,language,published_at,category', { count: 'exact' })
      .eq('status', 'active').lte('published_at', since)
      .or(`language.eq.en,and(language.eq.es,or(${spanishCoverage}))`)
      .or(`and(${original}),and(${richReport})`)
      .order('published_at', { ascending: false }).order('id').range(from, to)),
    readAll((from, to) => db.from('events')
      .select('id,slug,updated_at', { count: 'exact' })
      .eq('status', 'approved').or(`start_time.gte.${since},end_time.gt.${since}`)
      .order('id').range(from, to)),
    readAll((from, to) => db.from('businesses')
      .select('id,slug,address,updated_at', { count: 'exact' })
      .eq('status', 'active').not('city', 'is', null)
      .not('latitude', 'is', null).not('longitude', 'is', null)
      .or('and(rating.gt.0,review_count.gt.0),website.not.is.null').order('id').range(from, to)),
    readAll((from, to) => db.from('neighborhoods')
      .select('slug', { count: 'exact' }).order('slug').range(from, to)),
    loadGuides(), loadBriefings(), loadTopics(),
  ]);

  const entries = new Map<string, string>();
  function add(path: string | null, updatedAt?: string | null, news = '') {
    if (!path || entries.has(path)) return;
    const modified = timestamp(updatedAt);
    entries.set(path, '<url><loc>' + escapeXml(ORIGIN + path) + '</loc>'
      + (modified ? '<lastmod>' + modified + '</lastmod>' : '') + news + '</url>');
  }

  staticPaths.forEach(path => add(path));
  if (topics.length) add('/topics');
  for (const topic of topics) add(pathFor('topics', topic.slug), topic.updatedAt);
  for (const category of ['local_news', 'politics', 'business', 'sports', 'entertainment', 'traffic']) {
    const reports = articles.filter(a => a.category === category && a.language === 'en');
    if (reports.length >= 5) add('/news?category=' + category, reports[0].published_at);
  }
  for (const guide of guides) if (!guide.noindex) add(pathFor('guides', guide.slug), guide.updatedAt);
  for (const issue of briefings) add(pathFor('briefings', issue.slug), issue.updatedAt);
  for (const place of areas) add(pathFor('neighborhoods', place.slug));
  for (const business of businesses) {
    if (/^\s*\d+/.test(business.address || '')) add(pathFor('businesses', business.slug || business.id), business.updated_at);
  }
  for (const event of [...events, ...eventPicks.filter(e => overlaps(e, now))]) {
    add(pathFor('events', event.slug || event.id), event.updated_at);
  }
  let recentOriginals = 0;
  for (const article of articles) {
    const published = timestamp(article.published_at);
    const title = cleanStoryText(article.title);
    if (!title || !published) continue;
    let news = '';
    if (article.content_type === 'original' && recentOriginals < 1000 && +now - Date.parse(published) < 172_800_000) {
      recentOriginals++;
      news = '<news:news><news:publication><news:name>904News</news:name><news:language>'
        + (article.language === 'es' ? 'es' : 'en') + '</news:language></news:publication>'
        + '<news:publication_date>' + published + '</news:publication_date><news:title>' + escapeXml(title) + '</news:title></news:news>';
    }
    // Engagement counters can change updated_at without an editorial change.
    add(pathFor('news', article.slug || article.id), null, news);
  }
  const extension = recentOriginals ? ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"' : '';
  return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${extension}>\n${[...entries.values()].join('\n')}\n</urlset>`;
}

export function sitemap(): Promise<Response> {
  return responseFor('application/xml', buildSitemap);
}

async function buildFeed() {
  const db = publicClient();
  const { data, error } = await db.from('articles')
    .select('id,slug,title,ai_summary,source_name,source_url,category,published_at,content_type')
    .eq('status', 'active').eq('language', 'en').lte('published_at', new Date().toISOString())
    .or(`and(${original}),and(${richReport})`)
    .order('published_at', { ascending: false }).order('id').limit(50);
  if (error || !data) throw error ?? new Error('Missing feed data');
  const items = new Map<string, string>();
  for (const row of data) {
    const path = pathFor('news', row.slug || row.id);
    const published = timestamp(row.published_at);
    const title = cleanStoryText(row.title);
    const summary = cleanStoryText(row.ai_summary);
    const publisher = cleanStoryText(row.source_name);
    if (!path || !published || !title || !publisher) continue;
    let source = '';
    if (row.content_type === 'aggregated') {
      try {
        const url = new URL(row.source_url || '');
        if (!/^https?:$/.test(url.protocol) || url.username || url.password || !summary) continue;
        url.hash = '';
        for (const key of Array.from(url.searchParams.keys())) {
          if (/^(?:utm_|gclid$|fbclid$|access_token$|api[_-]?key$|key$)/i.test(key)) url.searchParams.delete(key);
        }
        source = url.href;
      } catch { continue; }
    }
    const link = escapeXml(ORIGIN + path);
    const key = source || link;
    if (items.has(key)) continue;
    const description = source ? publisher + ' · 904News summary. ' + summary : summary;
    items.set(key, '<item><title>' + escapeXml(title) + '</title><link>' + link + '</link>'
      + '<guid isPermaLink="true">' + link + '</guid><pubDate>' + new Date(published).toUTCString() + '</pubDate>'
      + '<category>' + escapeXml(storyCategory(row.category)) + '</category>'
      + (description ? '<description>' + escapeXml(description) + '</description>' : '')
      + (source ? '<dc:source>' + escapeXml(source) + '</dc:source>' : '') + '</item>');
    if (items.size === 25) break;
  }
  return `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>904News | Jacksonville news</title>
<link>${ORIGIN}/news</link>
<atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml" />
<description>Jacksonville headlines and local context from 904News, with attribution to the original publishers.</description>
<language>en-US</language>
${[...items.values()].join('\n')}
</channel></rss>`;
}

export function rss(): Promise<Response> {
  return responseFor('application/rss+xml', buildFeed);
}
