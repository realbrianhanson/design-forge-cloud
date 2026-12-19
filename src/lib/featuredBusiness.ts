import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness, type Business } from './publicBusiness';

export const featuredBusinessKey = (limit = 4) => ['featured-businesses', limit] as const;

// Keep displayed ratings untouched. For recommendations only, balance small samples
// against the group's mean rating, using its median number of reviews as the prior.
export function recommendedOrder(listings: Business[]) {
  const rated = listings.filter(b => b.rating && b.review_count);
  const mean = rated.reduce((sum, b) => sum + b.rating!, 0) / (rated.length || 1);
  const volumes = rated.map(b => b.review_count!).sort((a, b) => a - b);
  const weight = volumes[Math.floor(volumes.length / 2)] || 1;
  const score = (b: Business) => b.rating
    ? (b.rating * (b.review_count || 0) + weight * mean) / ((b.review_count || 0) + weight) : 0;
  return (a: Business, b: Business) => Number(!!b.is_featured) - Number(!!a.is_featured)
    || score(b) - score(a) || (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name);
}

export async function fetchFeaturedBusinesses(client: SupabaseClient<Database>, limit = 4): Promise<Business[]> {
  if (limit <= 0) return [];
  const { data, error } = await client.from('businesses')
    .select(PUBLIC_BUSINESS_COLUMNS).eq('status', 'active')
    .order('is_featured', { ascending: false, nullsFirst: false })
    .order('rating', { ascending: false, nullsFirst: false })
    .order('review_count', { ascending: false, nullsFirst: false })
    .order('id').limit(Math.max(limit * 10, 40));
  if (error) throw error;

  const candidates = data.map(sanitizeBusiness);
  candidates.sort(recommendedOrder(candidates));
  const picks: Business[] = [];
  const categories = new Set<string>();
  const names = new Set<string>();
  for (const place of candidates) {
    const name = place.name.toLowerCase();
    if (!place.is_featured && (categories.has(place.category) || names.has(name))) continue;
    picks.push(place);
    categories.add(place.category);
    names.add(name);
    if (picks.length === limit) return picks;
  }
  for (const place of candidates) {
    if (names.has(place.name.toLowerCase())) continue;
    names.add(place.name.toLowerCase());
    picks.push(place);
    if (picks.length === limit) break;
  }
  return picks;
}
