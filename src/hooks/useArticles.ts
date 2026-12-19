import { queryOptions, infiniteQueryOptions, useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/hooks/useLanguage';
import { spanishCoverage } from '@/lib/coverage';

const minute = 60_000;
const since = (hours: number) => new Date(Date.now() - hours * 60 * minute).toISOString();
const published = () => 'published_at.is.null,published_at.lte.' + new Date().toISOString();

function feed(language: string, count = false) {
  const query = supabase.from('articles')
    .select('*', count ? { count: 'exact' } : {})
    .eq('status', 'active')
    .eq('language', language)
    .or(published());
  if (language === 'es') query.or(spanishCoverage);
  return query;
}

function latest(language: string, count = false) {
  return feed(language, count)
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('id');
}

export const breakingNewsOptions = (language = 'en') => {
  return queryOptions({
    queryKey: ['breaking-news', language],
    queryFn: async () => {
      const { data, error } = await latest(language).eq('is_breaking', true)
        .gte('published_at', since(24)).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 5 * minute,
  });
};

export const useBreakingNews = () => {
  const { language } = useLanguage();
  return useQuery(breakingNewsOptions(language));
};

export const featuredArticleOptions = (language = 'en') => {
  return queryOptions({
    queryKey: ['featured-article', language],
    queryFn: async () => {
      const featured = await latest(language).eq('is_featured', true)
        .gte('published_at', since(72)).limit(1).maybeSingle();
      if (featured.error) throw featured.error;
      if (featured.data) return featured.data;
      const { data, error } = await latest(language).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 5 * minute,
  });
};

export const useFeaturedArticle = () => {
  const { language } = useLanguage();
  return useQuery(featuredArticleOptions(language));
};

export const latestArticlesOptions = (excludeId?: string, limit = 6, language = 'en') => {
  return queryOptions({
    queryKey: ['latest-articles', excludeId, limit, language],
    queryFn: async () => {
      const query = latest(language).limit(limit);
      if (excludeId) query.neq('id', excludeId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * minute,
  });
};

export const useLatestArticles = (excludeId?: string, limit = 6) => {
  const { language } = useLanguage();
  return useQuery(latestArticlesOptions(excludeId, limit, language));
};

export const infiniteArticlesOptions = (category = '', pageSize = 10, language = 'en') => {
  return infiniteQueryOptions({
    queryKey: ['infinite-articles', category, pageSize, language],
    queryFn: async ({ pageParam = 0, signal }) => {
      const start = pageParam * pageSize;
      const query = latest(language, true);
      if (category === 'local' || category === 'local_news') {
        query.in('category', ['local', 'local_news']);
      } else if (category) {
        query.eq('category', category);
      }
      const { data, error, count } = await query.range(start, start + pageSize - 1).abortSignal(signal);
      if (error) throw error;
      const more = data.length === pageSize && (count == null || start + data.length < count);
      return { articles: data, nextPage: more ? pageParam + 1 : undefined, totalCount: count ?? 0 };
    },
    getNextPageParam: lastPage => lastPage.nextPage,
    initialPageParam: 0,
    staleTime: 5 * minute,
  });
};

export const useInfiniteArticles = (category = '', pageSize = 10) => {
  const { language } = useLanguage();
  return useInfiniteQuery(infiniteArticlesOptions(category, pageSize, language));
};

export const trendingArticlesOptions = (limit = 5, language = 'en') => {
  return queryOptions({
    queryKey: ['trending-articles', limit, language],
    queryFn: async () => {
      const { data, error } = await feed(language)
        .gte('published_at', since(7 * 24))
        .gt('view_count', 0)
        .order('view_count', { ascending: false })
        .order('published_at', { ascending: false }).limit(limit);
      if (error) throw error;
      return data;
    },
    staleTime: 10 * minute,
  });
};

export const useTrendingArticles = (limit = 5) => {
  const { language } = useLanguage();
  return useQuery(trendingArticlesOptions(limit, language));
};

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export const articleOptions = (slugOrId: string) => {
  return queryOptions({
    queryKey: ['article', slugOrId],
    queryFn: async () => {
      const by = (field: 'id' | 'slug') => supabase.from('articles')
        .select('*').eq('status', 'active').or(published()).eq(field, slugOrId).maybeSingle();
      const result = await by('slug');
      if (result.error) throw result.error;
      if (result.data || !uuid.test(slugOrId)) return result.data;
      const { data, error } = await by('id');
      if (error) throw error;
      return data;
    },
    enabled: !!slugOrId,
  });
};

export const useArticle = (slugOrId: string) => {
  return useQuery(articleOptions(slugOrId));
};

export const relatedArticlesOptions = (category: string, excludeId: string, limit = 3, language = 'en') => {
  return queryOptions({
    queryKey: ['related-articles', category, excludeId, limit, language],
    queryFn: async () => {
      const { data, error } = await latest(language).eq('category', category).neq('id', excludeId).limit(limit);
      if (error) throw error;
      return data;
    },
    enabled: !!category && !!excludeId,
    staleTime: 10 * minute,
  });
};

export const useRelatedArticles = (category: string, excludeId: string, limit = 3, articleLanguage?: string) => {
  const { language } = useLanguage();
  return useQuery(relatedArticlesOptions(category, excludeId, limit, articleLanguage || language));
};
