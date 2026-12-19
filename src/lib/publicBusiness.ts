import type { Tables } from '@/integrations/supabase/types';

export type Business = Tables<'businesses'>;
type PublicRow = Omit<Business, 'email' | 'phone' | 'claimed_by' | 'external_id'>;

// A wildcard fails the entire PostgREST request for guests. Keep contacts and owner IDs out of public caches.
export const PUBLIC_BUSINESS_COLUMNS = 'id,name,slug,description,short_description,category,subcategories,address,city,state,zip_code,neighborhood_id,website,hours,price_level,rating,review_count,logo_url,cover_image_url,gallery_urls,claimed,verified,is_featured,status,view_count,created_at,updated_at,source,last_synced_at,latitude,longitude,amenities';

function publicUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    if (Array.from(url.searchParams.keys()).some(key => /^(key|api[_-]?key|access_token)$/i.test(key))) return null;
    if (/(?:^|\.)googleapis\.com$/i.test(url.hostname) && /photo|media/i.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

// Legacy Geoapify imports sometimes picked a generic building tag ahead of the business type.
// Limit these display corrections to those imports. Do not relabel owner submissions.
function displayCategory({ category, name, source }: PublicRow) {
  if (source !== 'geoapify' || !['home-services', 'shopping', 'professional'].includes(category)) return category;
  if (/\b(pharmacy|walgreens)\b/i.test(name)) return 'health';
  if (/\b(bank|credit union|chase|wells fargo|suntrust|synovus)\b/i.test(name)) return 'financial-services';
  if (/\b(ymca|gym|fitness|wellness complex|cycling studios)\b/i.test(name)) return 'fitness';
  if (/\b(restaurant|cafe|coffee|grill|grille|bistro|barbecue|pizza|diner|starbucks|waffle house|brewery|cracker barrel|tacolu|the bearded pig|la nopalera|mezza luna|tratoria|java game haus|bj’s brewhouse|bj's brewhouse)\b/i.test(name)) return 'restaurants';
  // A bare name may refer to more than one kind of business.
  if (category === 'home-services' && /^bj['’]s$/i.test(name)) return 'other';
  return category;
}

export function sanitizeBusiness(row: PublicRow): Business {
  return {
    ...row, email: null, phone: null, claimed_by: null, external_id: null,
    category: displayCategory(row),
    website: publicUrl(row.website),
    logo_url: publicUrl(row.logo_url),
    cover_image_url: publicUrl(row.cover_image_url),
    gallery_urls: row.gallery_urls?.map(publicUrl).filter((url): url is string => !!url) ?? null,
    rating: row.rating != null && row.rating > 0 && row.rating <= 5 ? Number(row.rating) : null,
    price_level: row.price_level && row.price_level > 0 && row.price_level <= 4 ? row.price_level : null,
  };
}

export function businessAddress(b: Business) {
  return [b.address, b.city, [b.state, b.zip_code].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

export function mapsUrl(b: Business, directions = false) {
  const place = encodeURIComponent([b.name, businessAddress(b)].filter(Boolean).join(', '));
  return directions
    ? `https://www.google.com/maps/dir/?api=1&destination=${place}`
    : `https://www.google.com/maps/search/?api=1&query=${place}`;
}

export function hasLocation(b: Business): b is Business & { latitude: number; longitude: number } {
  return Number.isFinite(b.latitude) && Number.isFinite(b.longitude)
    && Math.abs(b.latitude!) <= 90 && Math.abs(b.longitude!) <= 180 && !!(b.latitude || b.longitude);
}

export function businessHours(hours: Business['hours']) {
  const schedule: Record<string, string> = {};
  if (Array.isArray(hours)) {
    for (const entry of hours) {
      if (typeof entry !== 'string') continue;
      const divider = entry.indexOf(':');
      if (divider > 0) schedule[entry.slice(0, divider).trim().toLowerCase()] = entry.slice(divider + 1).trim();
    }
  } else if (hours && typeof hours === 'object') {
    for (const [day, value] of Object.entries(hours)) {
      if (typeof value === 'string') schedule[day.toLowerCase()] = value;
    }
  }
  return schedule;
}

export function categoryName(category: string, es: boolean) {
  const labels: Record<string, [string, string]> = {
    restaurants: ['Food & drink', 'Comida y bebida'],
    fitness: ['Fitness', 'Gimnasios'],
    health: ['Health', 'Salud'],
    shopping: ['Shopping', 'Compras'],
    professional: ['Professional services', 'Servicios profesionales'],
    other: ['Other', 'Otros'],
    'home-services': ['Home services', 'Servicios para el hogar'],
    'financial-services': ['Banking & finance', 'Bancos y finanzas'],
  };
  return labels[category]?.[es ? 1 : 0] ?? category.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());
}
