import type { Tables } from '@/integrations/supabase/types';
import { cleanStoryText } from '@/lib/storyPresentation';
import { usablePhoto } from '@/components/StoryImage';
import { jacksonvilleDay } from '../../supabase/functions/_shared/jacksonville';

type TopicRow = Pick<Tables<'articles'>,
  'id' | 'slug' | 'title' | 'source_name' | 'source_url' | 'published_at' | 'excerpt' | 'image_url'
>;

export interface TopicUpdate {
  id: string;
  title: string;
  href: string;
  summary: string;
  source: string;
  sourceUrl: string;
  publishedAt: string;
  image: string | null;
}

export interface LocalTopic {
  slug: string;
  name: string;
  title: string;
  description: string;
  introduction: string;
  image: string | null;
  updatedAt: string;
  updates: TopicUpdate[];
}

export const TOPIC_METHODOLOGY = 'We group published English-language reports from the past 90 days by words in their headlines. Each timeline needs three distinct reports across two Jacksonville dates and an update in the past 21 days. We remove repeated links and similar headlines. The excerpts come from the linked publishers.';

// The candidate words limit the database payload. Only the stricter headline rules
// decide whether a story belongs on a timeline. AI summaries cannot trigger matches.
const topics = [
  ['duval-schools', 'Duval schools', 'Duval County Public Schools and school board news', ['Duval', 'DCPS'], /\b(?:DCPS|Duval(?: County)? (?:Public )?(?:schools?|teachers?|students?|elementary))\b|\bDuval\b.*\bschool board\b/i],
  ['jacksonville-jaguars', 'Jaguars', 'Jacksonville Jaguars news and team updates', ['Jaguars'], /\bjaguars\b/i],
  ['jaxport', 'JAXPORT', 'JAXPORT and Port of Jacksonville news', ['Jaxport', 'Port of Jacksonville', 'Jacksonville Port'], /\b(?:JAXPORT|Port of Jacksonville|Jacksonville Port Authority)\b/i],
  ['jta', 'JTA', 'Jacksonville Transportation Authority and Skyway news', ['JTA', 'Skyway', 'Jacksonville Transportation'], /\b(?:JTA|Jacksonville Transportation Authority|Skyway)\b/i],
  ['jea', 'JEA', 'JEA news and Jacksonville utility updates', ['JEA'], /\bJEA\b/i],
  ['city-hall', 'City Hall', 'Jacksonville City Council and mayor’s office news', ['Deegan', 'City Council'], /\b(?:Donna Deegan|Mayor Deegan|Deegan.*Jacksonville|(?:Jacksonville|Jax) City Council|City Council.*(?:JTA|JEA|Jacksonville|Jax|Eastside|Duval))\b/i],
  ['downtown-development', 'Downtown development', 'Downtown Jacksonville development and riverfront projects', ['Downtown', 'Riverfront Plaza'], /\bRiverfront Plaza\b|\bDowntown\b.*\b(?:building|stadium|development|publix|incentives|tower|high-rise)\b|\b(?:incentives|tower|stadium|development)\b.*\bDowntown\b/i],
  ['beaches', 'The Beaches', 'Jacksonville Beach, Neptune Beach and Atlantic Beach news', ['Beach'], /\b(?:(?:Jacksonville|Neptune|Atlantic) Beach|the Beaches)\b/i],
  ['st-augustine', 'St. Augustine', 'St. Augustine news and city updates', ['Augustine'], /\bSt\.? Augustine\b/i],
  ['jso', 'JSO', 'Jacksonville Sheriff’s Office news and investigations', ['JSO', 'Jacksonville Sheriff'], /\b(?:JSO|Jacksonville Sheriff['’]s Office)\b/i],
] as const;

const day = 86_400_000;
const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });

function originalLink(value: string | null) {
  try {
    const url = new URL(value || '');
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
    }
    return url.href;
  } catch {
    return null;
  }
}

function words(title: string) {
  return new Set(title.toLowerCase().replace(/^(?:update|breaking news|video|the jaxson)\s*[:|–-]\s*/, '')
    .match(/[a-z0-9]+/g)?.filter(word => !/^(a|an|and|in|of|on|the|to|for)$/.test(word)));
}

function repeated(a: Set<string>, b: Set<string>) {
  // Races in different school board districts can have nearly identical headlines.
  const numbers = (set: Set<string>) => [...set].filter(word => /^\d+$/.test(word)).join(',');
  if (numbers(a) !== numbers(b)) return false;
  const overlap = [...a].filter(word => b.has(word)).length;
  return overlap > 0 && (2 * overlap) / (a.size + b.size) >= 0.85;
}

function preview(text: string | null) {
  const excerpt = cleanStoryText(text);
  if (excerpt.length <= 225) return excerpt;
  const short = excerpt.slice(0, 220);
  const end = short.lastIndexOf('. ');
  if (end >= 65) return short.slice(0, end + 1);
  return short.replace(/\s+\S*$/, '') + '…';
}

export function buildTopics(rows: TopicRow[], now = new Date()): LocalTopic[] {
  const updates: TopicUpdate[] = [];
  for (const row of rows) {
    if (!row.published_at || !row.excerpt) continue;
    const time = Date.parse(row.published_at);
    if (!Number.isFinite(time) || time > +now || time < +now - 90 * day) continue;
    const title = cleanStoryText(row.title);
    const sourceUrl = originalLink(row.source_url);
    const source = cleanStoryText(row.source_name);
    const summary = preview(row.excerpt);
    if (!title || !source || !sourceUrl || !summary || summary === '…' || summary === title) continue;
    updates.push({
      id: row.id, title, sourceUrl, source, summary, publishedAt: row.published_at,
      href: '/news/' + encodeURIComponent(row.slug || row.id),
      image: usablePhoto(row.image_url) ? row.image_url : null,
    });
  }
  updates.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const result: LocalTopic[] = [];
  for (const [slug, name, title, , pattern] of topics) {
    const matched: TopicUpdate[] = [];
    const titles: Set<string>[] = [];
    const links = new Set<string>();
    for (const update of updates) {
      if (!pattern.test(update.title) || links.has(update.sourceUrl)) continue;
      const terms = words(update.title);
      if (titles.some(other => repeated(terms, other))) continue;
      matched.push(update);
      titles.push(terms);
      links.add(update.sourceUrl);
    }
    const newest = matched[0];
    const oldest = matched[matched.length - 1];
    if (matched.length < 3 || Date.parse(newest.publishedAt) < +now - 21 * day ||
        jacksonvilleDay(newest.publishedAt) === jacksonvilleDay(oldest.publishedAt)) continue;
    const publishers = [...new Set(matched.map(item => item.source))];
    const byline = new Intl.ListFormat('en-US', { type: 'conjunction' }).format(publishers);
    result.push({
      slug, name, title, updates: matched, updatedAt: newest.publishedAt, image: newest.image,
      description: newest.title + ' · ' + newest.source + ', ' + label.format(new Date(newest.publishedAt)),
      introduction: 'Follow ' + matched.length + ' reports from ' + byline + ', published between ' +
        label.format(new Date(oldest.publishedAt)) + ' and ' + label.format(new Date(newest.publishedAt)) + '.',
    });
  }
  return result.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export async function loadTopics(): Promise<LocalTopic[]> {
  const { supabase } = await import('@/integrations/supabase/client');
  const now = new Date();
  const candidates = [...new Set(topics.flatMap(topic => [...topic[3]]))];
  const { data, error } = await supabase.from('articles')
    .select('id,slug,title,source_name,source_url,image_url,published_at,excerpt')
    .eq('status', 'active').eq('language', 'en').eq('enrichment_status', 'complete')
    .gte('published_at', new Date(+now - 90 * day).toISOString()).lte('published_at', now.toISOString())
    .or(candidates.map(term => 'title.ilike.*' + term + '*').join(','))
    .order('published_at', { ascending: false }).order('id').limit(1000);
  if (error) throw error;
  return buildTopics(data, now);
}
