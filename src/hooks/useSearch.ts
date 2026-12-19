import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import { eventPicks } from '@/lib/eventPicks';
import { overlaps } from '@/lib/eventTime';
import { spanishCoverage } from '@/lib/coverage';
import { PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness } from '@/lib/publicBusiness';
import type { Tables } from '@/integrations/supabase/types';
import { matchesNeighborhood, neighborhoodDescription, neighborhoodQuery, nearbyFilter } from './useNeighborhoods';

export const resultTypes = ['neighborhood', 'article', 'event', 'business'] as const;
export type SearchResultType = typeof resultTypes[number];
export type SearchTab = 'all' | SearchResultType;
export const pageSize = 12;
export const searchLimit = 100;

export function useSearchLabels() {
  const { language, t } = useLanguage();
  return {
    all: language === 'es' ? 'Todo' : 'All',
    article: t.nav.news, event: t.nav.events, business: t.nav.businesses, neighborhood: t.nav.neighborhoods,
  };
}

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  excerpt?: string | null;
  date?: string | null;
  category?: string | null;
  location?: string | null;
  slug?: string | null;
  image_url?: string | null;
}

interface SearchGroup {
  type: SearchResultType;
  results: SearchResult[];
  count: number;
}

export function getResultPath(result: SearchResult) {
  const paths = { article: 'news', event: 'events', business: 'businesses', neighborhood: 'neighborhoods' };
  return `/${paths[result.type]}/${encodeURIComponent(result.slug || result.id)}`;
}

export function searchPath(query: string, type: SearchTab = 'all', page = 1) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (type !== 'all') params.set('type', type);
  if (page > 1) params.set('page', String(page));
  return params.size ? `/search?${params}` : '/search';
}

// PostgREST's OR syntax requires a quoted value for commas and parentheses.
// Treat LIKE wildcards as literal input, so e.g. "20%" stays a useful search.
function contains(query: string, columns: string[]) {
  const term = query.replace(/[%_]/g, '\\$&').replace(/["\\]/g, '\\$&');
  return columns.map(column => `${column}.ilike."%${term}%"`).join(',');
}

async function searchGroup(
  type: SearchResultType, term: string, language: string, start: number, size: number, signal: AbortSignal,
  places: Promise<Tables<'neighborhoods'>[]>,
): Promise<SearchGroup> {
  const end = start + size - 1;
  const now = new Date().toISOString();
  if (type === 'article') {
    const query = supabase.from('articles')
      .select('id,title,excerpt,ai_summary,slug,category,published_at,image_url,source_name', { count: 'exact' })
      .eq('status', 'active').eq('language', language).lte('published_at', now)
      .or(contains(term, ['title', 'excerpt', 'ai_summary', 'source_name', 'category']));
    if (language === 'es') query.or(spanishCoverage);
    const { data, error, count } = await query.order('published_at', { ascending: false }).order('id')
      .range(start, end).abortSignal(signal);
    if (error) throw error;
    const results = data.map(item => ({
      ...item, type, date: item.published_at, location: item.source_name,
      excerpt: item.ai_summary || item.excerpt,
    }));
    return { type, results, count: count ?? results.length };
  }
  if (type === 'event') {
    const { data, error, count } = await supabase.from('events')
      .select('id,title,short_description,description,slug,category,start_time,location_name,image_url', { count: 'exact' })
      .eq('status', 'approved').or(`start_time.gte.${now},end_time.gt.${now}`)
      .or(contains(term, ['title', 'short_description', 'description', 'location_name', 'location_address', 'category']))
      .order('start_time').order('id').range(start, end).abortSignal(signal);
    if (error) throw error;
    const picks = !count && !start ? eventPicks.filter(item => overlaps(item, new Date(now))
      && [item.title, item.description, item.location_name, item.location_address, item.category, item.area?.replace(/-/g, ' ')]
        .some(value => value?.toLocaleLowerCase().includes(term.toLocaleLowerCase()))) : [];
    const results = (data.length ? data : picks.slice(0, size)).map(item => ({
      ...item, type, date: item.start_time, location: item.location_name,
      excerpt: item.short_description || item.description,
    }));
    return { type, results, count: count || picks.length || results.length };
  }
  if (type === 'business') {
    // A query like “Downtown” also finds places listed only by ZIP code.
    const area = (await places.catch((): Tables<'neighborhoods'>[] => [])).find(place =>
      [place.slug, place.name.toLowerCase()].includes(term.toLowerCase()));
    const match = contains(term, ['name', 'short_description', 'description', 'category', 'address', 'zip_code']);
    const { data, error, count } = await supabase.from('businesses')
      .select(PUBLIC_BUSINESS_COLUMNS, { count: 'exact' })
      .eq('status', 'active')
      .or(area ? `${match},${nearbyFilter(area, false)}` : match)
      .order('rating', { ascending: false, nullsFirst: false }).order('id')
      .range(start, end).abortSignal(signal);
    if (error) throw error;
    const results = data.map(sanitizeBusiness).map(item => ({
      ...item, type, title: item.name, location: item.address,
      excerpt: item.short_description || item.description, image_url: item.cover_image_url || item.logo_url,
    }));
    return { type, results, count: count ?? results.length };
  }
  // The small neighborhood directory also matches ZIP prefixes and named landmarks.
  const data = await places;
  const exact = data.filter(item => [item.name.toLowerCase(), item.slug].includes(term.toLowerCase()));
  const matches = exact.length ? exact : data.filter(item => matchesNeighborhood(item, term));
  const results = matches.slice(start, end + 1).map(item => ({
    id: item.id, slug: item.slug, type, title: item.name, location: item.zip_codes?.join(', '),
    excerpt: neighborhoodDescription(item, language),
  }));
  return { type, results, count: matches.length };
}

export function useSearch(query: string, type: SearchTab = 'all', page = 1) {
  const { language } = useLanguage();
  const clean = query.trim().slice(0, searchLimit).replace(/\*/g, '').trim();
  const [term, setTerm] = useState(clean);
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(clean), 275);
    return () => window.clearTimeout(timer);
  }, [clean]);

  const ready = clean.length >= 2;
  const waiting = clean !== term;
  const search = useQuery({
    queryKey: ['search', term, language, type, page],
    enabled: ready && !waiting,
    queryFn: async ({ signal, client }) => {
      const places = type === 'article' || type === 'event' ? Promise.resolve([]) : client.fetchQuery(neighborhoodQuery);
      const types = type === 'all' ? resultTypes : [type];
      const tasks = types.map(kind => {
        const limit = type === 'all' ? (kind === 'article' ? 5 : 3) : pageSize;
        return searchGroup(kind, term, language, (page - 1) * limit, limit, signal, places);
      });
      const settled = await Promise.allSettled(tasks);
      const groups: SearchGroup[] = [];
      const unavailable: SearchResultType[] = [];
      settled.forEach((result, i) => {
        if (result.status === 'fulfilled') groups.push(result.value);
        else unavailable.push(types[i]);
      });
      return { groups, unavailable, count: groups.reduce((sum, group) => sum + group.count, 0) };
    },
    staleTime: 30_000,
  });
  return {
    data: ready && !waiting ? search.data : undefined,
    ready,
    isLoading: ready && (waiting || search.isLoading),
    refetch: search.refetch,
    isFetching: search.isFetching,
  };
}
