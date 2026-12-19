import type { QueryClient } from '@tanstack/react-query';
import { notFound } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { frontPageOptions } from '@/hooks/useFrontPage';
import { articleOptions, breakingNewsOptions, infiniteArticlesOptions, relatedArticlesOptions, trendingArticlesOptions } from '@/hooks/useArticles';
import { upcomingEventsOptions, eventListingsOptions, eventOptions } from '@/hooks/useEvents';
import { businessOptions } from '@/hooks/useBusinesses';
import { businessDirectoryOptions } from '@/hooks/useBusinessDirectory';
import { neighborhoodQuery, neighborhoodHeadlinesOptions, neighborhoodArticlesOptions, neighborhoodBusinessesOptions, neighborhoodEventsOptions } from '@/hooks/useNeighborhoods';
import { weatherForecastOptions, currentWeatherOptions, weatherAlertsOptions } from '@/hooks/useWeather';
import { fetchFeaturedBusinesses, featuredBusinessKey } from './featuredBusiness';
import { loadTopics } from './topics';
import { loadGuides } from './localGuides';
import { loadBriefings, loadBriefing } from './briefings';

// Use the same public queries as the browser with a new cache per request.
// Missing records are 404s. Upstream errors must never be cached as deletions.
export async function loadPage(client: QueryClient, path: string, search: string) {
  const [, section, part] = path.split('/');
  const slug = part && decodeURIComponent(part);
  const areas = () => client.prefetchQuery(neighborhoodQuery);
  switch (section) {
    case '':
      await Promise.all([
        client.fetchQuery(frontPageOptions()), client.prefetchQuery(breakingNewsOptions()),
        client.prefetchQuery(upcomingEventsOptions()), areas(), client.prefetchQuery(currentWeatherOptions()),
        client.prefetchQuery({ queryKey: featuredBusinessKey(), queryFn: () => fetchFeaturedBusinesses(supabase) }),
      ]);
      break;
    case 'news': {
      if (slug && slug !== 'crime') {
        const story = await client.fetchQuery(articleOptions(slug));
        if (!story) throw notFound();
        if (story.category) await client.prefetchQuery(relatedArticlesOptions(story.category, story.id, 3, story.language || 'en'));
        break;
      }
      const requested = slug || new URLSearchParams(search).get('category')?.toLowerCase() || '';
      const category = requested === 'local' ? 'local_news' :
        ['local_news', 'crime', 'politics', 'business', 'sports', 'entertainment', 'weather', 'traffic'].includes(requested) ? requested : '';
      await Promise.all([client.fetchInfiniteQuery(infiniteArticlesOptions(category)), client.prefetchQuery(trendingArticlesOptions())]);
      break;
    }
    case 'events':
      if (slug) {
        const [event] = await Promise.all([client.fetchQuery(eventOptions(slug)), areas()]);
        if (!event) throw notFound();
      } else {
        await Promise.all([client.fetchQuery(eventListingsOptions()), areas()]);
      }
      break;
    case 'businesses':
      if (slug) {
        if (!await client.fetchQuery(businessOptions(slug))) throw notFound();
      } else {
        await Promise.all([client.fetchQuery(businessDirectoryOptions()), areas()]);
      }
      break;
    case 'neighborhoods': {
      if (!slug) {
        await Promise.all([client.fetchQuery(neighborhoodQuery), client.prefetchQuery(neighborhoodHeadlinesOptions())]);
        break;
      }
      const place = (await client.fetchQuery(neighborhoodQuery)).find(area => area.slug === slug);
      if (!place) throw notFound();
      await Promise.all([
        client.prefetchInfiniteQuery(neighborhoodArticlesOptions(place.id)),
        client.prefetchInfiniteQuery(neighborhoodBusinessesOptions(place)),
        client.prefetchInfiniteQuery(neighborhoodEventsOptions(place)),
      ]);
      break;
    }
    case 'weather':
      await Promise.all([
        client.prefetchQuery(currentWeatherOptions()),
        client.prefetchQuery(weatherForecastOptions('jacksonville', 14)),
        client.prefetchQuery(weatherAlertsOptions()),
      ]);
      break;
    case 'briefings':
      if (slug) {
        const issue = await client.fetchQuery({ queryKey: ['briefing', slug], queryFn: () => loadBriefing(slug) });
        if (!issue) throw notFound();
      } else {
        await client.fetchQuery({ queryKey: ['briefings'], queryFn: loadBriefings });
      }
      break;
    case 'topics': {
      const topics = await client.fetchQuery({ queryKey: ['topics'], queryFn: loadTopics });
      if (slug && !topics.some(topic => topic.slug === slug)) throw notFound();
      break;
    }
    case 'guides': {
      const guides = await client.fetchQuery({ queryKey: ['local-guides'], queryFn: loadGuides });
      if (slug && !guides.some(guide => guide.slug === slug)) throw notFound();
      break;
    }
  }
}
