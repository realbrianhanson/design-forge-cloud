import { recommendedOrder } from './featuredBusiness';
import { businessAddress, categoryName, hasLocation, type Business } from './publicBusiness';
import type { Tables } from '@/integrations/supabase/types';

type Neighborhood = Tables<'neighborhoods'>;
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().trim();
const byName = (a: Business, b: Business) => a.name.localeCompare(b.name);
const byReviews = (a: Business, b: Business) => (b.review_count ?? 0) - (a.review_count ?? 0);
const byRating = (a: Business, b: Business) => (b.rating ?? 0) - (a.rating ?? 0) || byReviews(a, b);

export function inArea(place: Business, area: Neighborhood) {
  return place.neighborhood_id
    ? place.neighborhood_id === area.id
    : !!place.zip_code && !!area.zip_codes?.includes(place.zip_code);
}

export function directoryResults(
  listings: Business[], neighborhoods: Neighborhood[], params: URLSearchParams, saved: string[],
) {
  const areaKey = params.get('neighborhood');
  const area = neighborhoods.find(n => n.slug === areaKey || n.id === areaKey);
  const category = params.get('category');
  const subcategories = params.get('subcategories')?.split(',').filter(Boolean) || [];
  const amenities = params.get('amenities')?.split(',').filter(Boolean) || [];
  const price = Number(params.get('price'));
  const rating = Number(params.get('rating'));
  const terms = normalize(params.get('q') || '').split(/\s+/).filter(Boolean);
  const onlySaved = params.get('saved') === '1';
  const savedIds = new Set(saved);
  const sort = params.get('sort');

  const matches = listings.filter(place => {
    if (onlySaved && !savedIds.has(place.id)) return false;
    if (areaKey && (!area || !inArea(place, area))) return false;
    if (price && price !== place.price_level) return false;
    if (rating && (place.rating ?? 0) < rating) return false;
    if (amenities.some(a => !place.amenities?.includes(a))) return false;
    if (terms.length) {
      const keywords = normalize([
        place.name, place.category, categoryName(place.category, false), categoryName(place.category, true),
        ...(place.subcategories || []), businessAddress(place), place.short_description, place.description,
        ...neighborhoods.filter(n => inArea(place, n)).map(n => n.name),
      ].join(' '));
      if (!terms.every(word => keywords.includes(word))) return false;
    }
    return true;
  });

  const counts = new Map<string, number>();
  for (const place of matches) counts.set(place.category, (counts.get(place.category) || 0) + 1);
  const categories = [...new Set(listings.map(place => place.category))].sort((a, b) =>
    Number(a === 'other') - Number(b === 'other') || categoryName(a, false).localeCompare(categoryName(b, false)));
  const inCategory = matches.filter(place => !category || category === place.category);
  const results = inCategory.filter(place =>
    !subcategories.length || subcategories.some(sub => place.subcategories?.includes(sub)));
  const recommended = recommendedOrder(listings);
  results.sort((a, b) => {
    switch (sort) {
      case 'name': return byName(a, b);
      case 'reviews': return byReviews(a, b) || byRating(a, b);
      case 'newest': return (b.created_at ?? '').localeCompare(a.created_at ?? '');
      case 'rating': return byRating(a, b) || byName(a, b);
      default: return recommended(a, b);
    }
  });
  return { results, counts, categories, area, total: matches.length };
}

// Compare short distances within the Jacksonville metro area. If coordinates are missing,
// prioritize matches by ZIP code, then use the rating and number of reviews.
export function nearbyBusinesses(business: Business, listings: Business[], limit = 3) {
  const distance = (other: Business) => {
    if (hasLocation(business) && hasLocation(other)) {
      return Math.hypot(other.latitude - business.latitude,
        (other.longitude - business.longitude) * Math.cos(business.latitude * Math.PI / 180));
    }
    return business.zip_code && business.zip_code === other.zip_code ? 1 : 2;
  };
  return listings.filter(other => other.id !== business.id && other.category === business.category)
    .sort((a, b) => distance(a) - distance(b) || byRating(a, b)).slice(0, limit);
}
