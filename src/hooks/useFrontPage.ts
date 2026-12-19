import { queryOptions, useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import { spanishCoverage } from '@/lib/coverage';
import { cleanStoryText } from '@/lib/storyPresentation';
import { usablePhoto } from '@/components/StoryImage';
import type { StoryPreview } from './useSavedStories';

export type FrontStory = StoryPreview & { is_featured: boolean | null; neighborhood_id: string | null };
const local = /\b(Jacksonville|Jax|Jaxport|Duval|Beaches|Nassau|Ponte Vedra|St\. Johns|St\. Augustine|Fernandina|Orange Park|San Marco|Riverside|Springfield|First Coast|Jaguars|Mandarin|Avondale|904)\b/i;

export function planEdition(rows: FrontStory[], now = Date.now()) {
  const titles = new Set<string>();
  const stories = rows.filter(row => {
    const key = cleanStoryText(row.title).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (!key || titles.has(key)) return false;
    titles.add(key);
    return true;
  });
  // Keep the latest column chronological. Prefer a recent local photograph
  // for the main story unless an editor has picked a specific feature.
  const recent = stories.filter(item => Date.parse(item.published_at || '') >= now - 72 * 3_600_000);
  const pool = recent.length ? recent : stories.slice(0, 5);
  const pictured = pool.filter(item => usablePhoto(item.image_url));
  const lead = recent.find(s => s.is_featured)
    ?? pictured.find(s => local.test(s.title))
    ?? pictured.find(s => s.neighborhood_id)
    ?? pictured[0] ?? stories[0];
  const rest = stories.filter(s => s !== lead);
  const latest = rest.slice(0, 4);
  const more = rest.slice(4);
  const seen = new Set([lead, ...latest].map(s => s?.image_url));
  const photos = more.filter(s => {
    if (!usablePhoto(s.image_url) || seen.has(s.image_url)) return false;
    seen.add(s.image_url);
    return true;
  });
  const additional = [...photos, ...more.filter(s => !photos.includes(s))];
  return { lead, latest, additional };
}

export function frontPageOptions(language = 'en') {
  return queryOptions({
    queryKey: ['front-page', language],
    queryFn: async ({ signal }) => {
      const query = supabase.from('articles')
        .select('id,slug,title,category,source_name,image_url,excerpt,published_at,created_at,is_featured,neighborhood_id')
        .eq('status', 'active').eq('language', language)
        .lte('published_at', new Date().toISOString())
        .order('published_at', { ascending: false }).order('id').limit(36);
      if (language === 'es') query.or(spanishCoverage);
      const { data, error } = await query.abortSignal(signal);
      if (error) throw error;
      return planEdition(data);
    },
    retry: 1,
    staleTime: 120_000,
    refetchInterval: 5 * 60_000,
  });
}

export function useFrontPage() {
  const { language } = useLanguage();
  return useQuery(frontPageOptions(language));
}
