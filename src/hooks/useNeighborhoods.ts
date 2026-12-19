import { useMemo } from 'react';
import { infiniteQueryOptions, queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useLanguage } from '@/hooks/useLanguage';
import { sourcedIncidents, type CrimeIncident } from '@/hooks/useCrimeData';
import { PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness } from '@/lib/publicBusiness';
import { eventPicks } from '@/lib/eventPicks';
import { overlaps } from '@/lib/eventTime';
import { spanishCoverage } from '@/lib/coverage';

type Neighborhood = Tables<'neighborhoods'>;
export type LocalHeadline = Pick<Tables<'articles'>, 'id' | 'slug' | 'title' | 'published_at' | 'image_url' | 'source_name'>;

// Short Spanish summaries for the English-only neighborhood directory.
const spanishDescriptions: Record<string, string> = {
  downtown: 'El centro de Jacksonville reúne estadios, espacios culturales y nuevos proyectos a orillas del río.',
  riverside: 'Entre calles arboladas y casas históricas hay restaurantes, pequeñas tiendas y espacios de arte.',
  avondale: 'Un barrio histórico con comercios, restaurantes y parques junto al río St. Johns.',
  'san-marco': 'La plaza de la fuente acoge eventos del barrio. Cerca hay tiendas, restaurantes y vistas al río.',
  southside: 'Zona residencial y comercial con restaurantes, entretenimiento y el centro comercial St. Johns Town Center.',
  arlington: 'Zona de larga tradición con comercios locales, acceso a las playas y sitios históricos como Fort Caroline.',
  mandarin: 'Zona residencial con parques y una historia ligada al cultivo de cítricos.',
  'jacksonville-beach': 'Del muelle al centro de Jax Beach hay tiendas de surf, restaurantes frente al mar y eventos durante todo el año.',
  'neptune-beach': 'Una pequeña comunidad costera de ambiente tranquilo en la First Coast de Florida.',
  'atlantic-beach': 'Una comunidad costera con parques y un centro de ambiente tranquilo.',
  'ponte-vedra': 'Zona costera conocida por sus playas, hoteles y el campo de golf TPC Sawgrass.',
  westside: 'Zona en crecimiento con centros comerciales y nuevos proyectos residenciales.',
  northside: 'Zona histórica que alberga el zoológico de Jacksonville y diversos espacios culturales.',
  springfield: 'Entre las casas restauradas de principios del siglo XX hay galerías de arte, cervecerías y restaurantes locales.',
  'orange-park': 'Comunidad residencial del condado de Clay con acceso a Jacksonville y un centro histórico.',
};

export function neighborhoodDescription(place: Pick<Neighborhood, 'slug' | 'description'>, language: string) {
  return language === 'es' && Object.prototype.hasOwnProperty.call(spanishDescriptions, place.slug)
    ? spanishDescriptions[place.slug] : place.description;
}

export function matchesNeighborhood(item: Pick<Neighborhood, 'name' | 'slug' | 'zip_codes' | 'highlights'>, search: string) {
  const term = search.trim().toLocaleLowerCase();
  return [item.name, item.slug, ...(item.zip_codes || []), ...(item.highlights || [])]
    .some(value => value.toLocaleLowerCase().includes(term));
}

export const neighborhoodQuery = queryOptions({
  queryKey: ['neighborhoods'],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from('neighborhoods').select('*')
      .order('display_order').abortSignal(signal);
    if (error) throw error;
    return data;
  },
  staleTime: 3_600_000, retry: 1,
});

export const useNeighborhoods = () => useQuery(neighborhoodQuery);

export const useNeighborhood = (slug: string) => {
  const result = useNeighborhoods();
  return { ...result, data: result.data?.find(item => item.slug === slug) ?? null };
};

export const useNeighborhoodMap = () => {
  const { data } = useNeighborhoods();
  return useMemo(() => new Map(data?.map(n => [n.id, n.name])), [data]);
};

// One left-embedded query gives each neighborhood its newest story without
// fetching the entire archive or issuing a separate request for every place.
export function neighborhoodHeadlinesOptions(language = 'en') {
  return queryOptions({
    queryKey: ['neighborhood-headlines', language],
    queryFn: async ({ signal }) => {
      const query = supabase.from('neighborhoods')
        .select('id,articles(id,slug,title,published_at,image_url,source_name)')
        .eq('articles.status', 'active').eq('articles.language', language)
        .lte('articles.published_at', new Date().toISOString())
        .order('published_at', { ascending: false, referencedTable: 'articles' })
        .limit(1, { referencedTable: 'articles' });
      if (language === 'es') query.or(spanishCoverage, { referencedTable: 'articles' });
      const { data, error } = await query.abortSignal(signal);
      if (error) throw error;
      return Object.fromEntries(data.map(place => [place.id, place.articles?.[0]])) as Record<string, LocalHeadline | undefined>;
    },
    staleTime: 300_000,
    retry: 1,
  });
}

export function useNeighborhoodHeadlines() {
  const { language } = useLanguage();
  return useQuery(neighborhoodHeadlinesOptions(language));
}

const size = 12;
function paged<T>(items: T[], count: number | null, page: number) {
  const hasNext = count == null ? items.length === size : (page + 1) * size < count;
  return { items, count, next: hasNext ? page + 1 : undefined };
}

export function neighborhoodArticlesOptions(id?: string, language = 'en') {
  return infiniteQueryOptions({
    queryKey: ['neighborhood-articles', id, language],
    queryFn: async ({ pageParam, signal }) => {
      const query = supabase.from('articles')
        .select('id,slug,title,category,source_name,image_url,excerpt,published_at,created_at', { count: 'exact' })
        .eq('neighborhood_id', id!).eq('status', 'active').eq('language', language)
        .lte('published_at', new Date().toISOString())
        .order('published_at', { ascending: false }).order('id');
      if (language === 'es') query.or(spanishCoverage);
      const { data, error, count } = await query.range(pageParam * size, (pageParam + 1) * size - 1).abortSignal(signal);
      if (error) throw error;
      return paged(data, count, pageParam);
    },
    enabled: !!id, initialPageParam: 0, getNextPageParam: page => page.next, staleTime: 300_000,
  });
}

export function useNeighborhoodArticles(id?: string) {
  const { language } = useLanguage();
  return useInfiniteQuery(neighborhoodArticlesOptions(id, language));
}

// A direct neighborhood tag takes precedence. Imports without tags can be
// shown as nearby using the public ZIP code, which may span several areas.
export function nearbyFilter(place: Neighborhood, events: boolean) {
  const zips = place.zip_codes?.filter(zip => /^\d{5}$/.test(zip)) ?? [];
  const fields = events
    ? zips.map(zip => `location_address.ilike.*${zip}*`)
    : zips.map(zip => `zip_code.eq.${zip}`);
  const name = place.name.replace(/[^a-zA-Z0-9 ]/g, '').trim();
  if (events && name) fields.push(`location_address.ilike.*${name}*`, `location_name.ilike.*${name}*`);
  return [`neighborhood_id.eq.${place.id}`, ...(fields.length ? [`and(neighborhood_id.is.null,or(${fields.join(',')}))`] : [])].join(',');
}

export function neighborhoodEventsOptions(place?: Neighborhood | null) {
  return infiniteQueryOptions({
    queryKey: ['neighborhood-events', place?.id],
    queryFn: async ({ pageParam, signal }) => {
      const now = new Date().toISOString();
      const { data, error, count } = await supabase.from('events').select('*', { count: 'exact' })
        .eq('status', 'approved').or(nearbyFilter(place!, true)).or(`start_time.gte.${now},end_time.gt.${now}`)
        .order('start_time').order('id').range(pageParam * size, (pageParam + 1) * size - 1).abortSignal(signal);
      if (error) throw error;
      if (!pageParam && !data.length) {
        const picks = eventPicks.filter(item => item.area === place!.slug && overlaps(item, new Date(now)));
        return paged(picks, picks.length, pageParam);
      }
      return paged(data, count, pageParam);
    },
    enabled: !!place, initialPageParam: 0, getNextPageParam: page => page.next, staleTime: 60_000,
  });
}

export function useNeighborhoodEvents(place?: Neighborhood | null) {
  return useInfiniteQuery(neighborhoodEventsOptions(place));
}

export function neighborhoodBusinessesOptions(place?: Neighborhood | null) {
  return infiniteQueryOptions({
    queryKey: ['neighborhood-businesses', place?.id],
    queryFn: async ({ pageParam, signal }) => {
      const { data, error, count } = await supabase.from('businesses').select(PUBLIC_BUSINESS_COLUMNS, { count: 'exact' })
        .eq('status', 'active').or(nearbyFilter(place!, false))
        .order('rating', { ascending: false, nullsFirst: false }).order('name').order('id')
        .range(pageParam * size, (pageParam + 1) * size - 1).abortSignal(signal);
      if (error) throw error;
      return paged(data.map(sanitizeBusiness), count, pageParam);
    },
    enabled: !!place, initialPageParam: 0, getNextPageParam: page => page.next, staleTime: 300_000,
  });
}

export function useNeighborhoodBusinesses(place?: Neighborhood | null) {
  return useInfiniteQuery(neighborhoodBusinessesOptions(place));
}

export function useNeighborhoodCrimeStats(id?: string) {
  return useQuery({
    queryKey: ['neighborhood-sourced-incidents', id],
    queryFn: async ({ signal }) => {
      const { data, error } = await sourcedIncidents().eq('neighborhood_id', id!)
        .gte('occurred_at', new Date(Date.now() - 7 * 86_400_000).toISOString())
        .order('occurred_at', { ascending: false }).abortSignal(signal);
      if (error) throw error;
      return data as CrimeIncident[];
    },
    enabled: !!id, staleTime: 300_000,
  });
}
