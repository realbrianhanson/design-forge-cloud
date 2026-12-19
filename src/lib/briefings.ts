import type { Tables } from '@/integrations/supabase/types';
import { cleanStoryText } from '@/lib/storyPresentation';
import { usablePhoto } from '@/components/StoryImage';
import { EASTERN, easternInstant, jacksonvilleDay } from '../../supabase/functions/_shared/jacksonville';

type Report = Pick<Tables<'articles'>,
  'id' | 'slug' | 'title' | 'source_name' | 'source_url' | 'image_url' | 'category' | 'ai_summary' |
  'local_impact' | 'published_at' | 'updated_at'
>;

export interface BriefingStory {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  impact: string | null;
  source: string;
  sourceUrl: string;
  image: string | null;
  publishedAt: string;
}

export interface Briefing {
  slug: string;
  title: string;
  description: string;
  image: string | null;
  updatedAt: string;
  stories: BriefingStory[];
}

const day = 86_400_000;
const localHeadline = /\b(jacksonville|jax|jaxport|first coast|duval|nassau|clay county|baker county|northeast florida|fernandina|st\.? johns|st\.? augustine|jea|jta|fscj|unf|jaguars|ponte vedra|mayport|riverside|springfield|mandarin|lavilla|san marco|downtown|amelia island|orange park|arlington|atlantic beach|neptune beach|regency|beaches|donna deegan|904)\b/i;

function leadScore(story: BriefingStory) {
  const local = localHeadline.test(story.title);
  const statewide = /\bFlorida\b/i.test(story.title);
  return (local ? 4 : statewide ? 2 : 0) + (story.image ? 1 : 0);
}
const editionDate = new Intl.DateTimeFormat('en-US', {
  month: 'long', day: 'numeric', year: 'numeric', timeZone: EASTERN,
});

function offsetDay(slug: string, offset: number) {
  return new Date(Date.parse(slug + 'T12:00:00Z') + offset * day).toISOString().slice(0, 10);
}

// Remove routine headline prefixes and compare distinctive words, not category tags.
function terms(value: string) {
  return new Set(value.toLowerCase().replace(/^(breaking(?: news)?|update|watch|photos|video)\s*[:|–-]+\s*/, '')
    .match(/[a-z0-9]+/g)?.filter(token => !/^(a|an|and|as|at|by|for|in|of|on|the|to|with)$/.test(token)));
}

function sameHeadline(a: Set<string>, b: Set<string>) {
  let both = 0;
  for (const word of a) if (b.has(word)) both++;
  if (!both) return false;
  if (a.size === b.size && both === a.size) return true;
  return both >= 4 && (2 * both) / (a.size + b.size) >= 0.8;
}

function sourceUrl(value: string | null) {
  try {
    const url = new URL(value || '');
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    url.hash = '';
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
    }
    return url.href;
  } catch {
    return null;
  }
}

// Recompute each issue from published, enriched reports. Unpublished stories disappear
// on the next read, and no database write, generation API, or nightly job is required.
export function buildBriefings(rows: Report[], now = new Date()): Briefing[] {
  const issues = new Map<string, { stories: BriefingStory[]; words: Set<string>[]; updated: number }>();
  for (const row of rows) {
    if (!row.published_at) continue;
    const published = Date.parse(row.published_at);
    if (!Number.isFinite(published) || published > +now) continue;
    const slug = jacksonvilleDay(new Date(published));
    const title = cleanStoryText(row.title);
    const summary = cleanStoryText(row.ai_summary);
    const source = cleanStoryText(row.source_name);
    const url = sourceUrl(row.source_url);
    if (!title || !source || !url || !summary || summary === title) continue;
    const issue = issues.get(slug) ?? { stories: [], words: [], updated: 0 };
    const words = terms(title);
    if (issue.stories.some(story => story.sourceUrl === url || story.id === row.id) ||
        issue.words.some(previous => sameHeadline(previous, words))) continue;
    issue.words.push(words);
    const modified = Date.parse(row.updated_at || '');
    issue.updated = Math.max(issue.updated, published, modified <= +now ? modified : published);
    issue.stories.push({
      id: row.id, slug: row.slug || row.id, title, category: row.category,
      source, sourceUrl: url, summary,
      impact: row.local_impact?.map(cleanStoryText).find(point => point && !summary.includes(point)) || null,
      image: usablePhoto(row.image_url) ? row.image_url : null,
      publishedAt: row.published_at,
    });
    issues.set(slug, issue);
  }

  const editions: Briefing[] = [];
  for (const [slug, issue] of issues) {
    if (issue.stories.length < 3) continue;
    // Prioritize stories whose headlines name the First Coast. Enriched summaries
    // often mention Jacksonville even for national stories, so don't rank by those.
    issue.stories.sort((a, b) => leadScore(b) - leadScore(a) || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const beats = new Set<string>();
    const first: BriefingStory[] = [];
    const rest: BriefingStory[] = [];
    for (const story of issue.stories) {
      (beats.has(story.category) ? rest : first).push(story);
      beats.add(story.category);
    }
    const stories = [...first, ...rest].slice(0, 6);
    const date = editionDate.format(new Date(stories[0].publishedAt));
    editions.push({
      slug,
      title: 'Jacksonville briefing for ' + date,
      description: stories.length + ' First Coast stories for ' + date + '. ' + stories[0].title,
      updatedAt: new Date(issue.updated).toISOString(),
      image: stories[0].image,
      stories,
    });
  }
  return editions.sort((a, b) => b.slug.localeCompare(a.slug));
}

async function reportsBetween(start: Date, end: Date, now: Date) {
  const { supabase } = await import('@/integrations/supabase/client');
  const rows: Report[] = [];
  const size = 500;
  while (true) {
    const { data, error } = await supabase.from('articles')
      .select('id,slug,title,category,ai_summary,local_impact,source_name,source_url,image_url,published_at,updated_at')
      .eq('status', 'active').eq('language', 'en').eq('enrichment_status', 'complete')
      .not('ai_summary', 'is', null).not('source_url', 'is', null)
      .gte('published_at', start.toISOString()).lt('published_at', end.toISOString()).lte('published_at', now.toISOString())
      .order('published_at', { ascending: false }).order('id').range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < size) return buildBriefings(rows, now);
  }
}

export async function loadBriefings(): Promise<Briefing[]> {
  const now = new Date();
  const today = jacksonvilleDay(now);
  return reportsBetween(easternInstant(offsetDay(today, -29))!, easternInstant(offsetDay(today, 1))!, now);
}

export async function loadBriefing(slug: string): Promise<Briefing | null> {
  const now = new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slug) || slug > jacksonvilleDay(now)) return null;
  const start = easternInstant(slug);
  if (!start) return null;
  const issues = await reportsBetween(start, easternInstant(offsetDay(slug, 1))!, now);
  return issues.find(issue => issue.slug === slug) ?? null;
}
