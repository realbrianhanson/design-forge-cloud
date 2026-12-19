import { createClient } from '@supabase/supabase-js';
import { addDays } from 'date-fns';
import type { Database, Tables } from '@/integrations/supabase/types';
import { eventPicks } from './eventPicks';
import {
  dayKey, directions, easternInstant, eventDate, eventPrice, eventTime, getDateRange,
  jacksonvilleDay, localDay, overlaps, ticketLink, type EventRow,
} from './eventTime';
import { businessAddress, mapsUrl, PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness, type Business } from './publicBusiness';
import { cleanStoryText } from './storyPresentation';

export const GUIDE_INDEX = {
  title: 'Jacksonville local guides',
  description: 'Plan a weekend in Jacksonville, look up free events or compare restaurants, cafés and gyms by neighborhood and ZIP code.',
};
export const GUIDE_SLUGS = [
  'this-weekend-in-jacksonville', 'free-things-to-do-in-jacksonville',
  'jacksonville-restaurants-by-neighborhood', 'jacksonville-coffee-shops-and-cafes',
  'jacksonville-gyms-and-fitness-centers',
];
type Area = Pick<Tables<'neighborhoods'>, 'id' | 'name' | 'slug' | 'zip_codes'>;
type QA = { question: string; answer: string };
export type GuideEntry = {
  title: string;
  href: string;
  group: string;
  detail: string;
  address: string;
  external: string | null;
  directions: string | null;
  image: string | null;
  date: string | null;
  price: string | null;
  rating: number | null;
  reviews: number | null;
};
export type LocalGuide = {
  slug: string;
  title: string;
  category: string;
  description: string;
  summary: string;
  image: string | null;
  updatedAt: string | null;
  entries: GuideEntry[];
  questions: QA[];
  methodology: string;
  more: string;
  kind: 'event' | 'place';
  noindex: boolean;
};

const count = (n: number) => n.toLocaleString('en-US');
function list(values: string[]) {
  if (values.length <= 2) return values.join(' and ');
  return values.slice(0, -1).join(', ') + ', and ' + values[values.length - 1];
}
const identity = (name: string) => name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const latestChange = (rows: { updated_at: string | null; created_at: string | null }[]) => {
  const newest = Math.max(...rows.map(r => Date.parse(r.updated_at || r.created_at || '') || 0));
  return newest > 0 ? new Date(newest).toISOString() : null;
};
function safeUrl(url: string | null) {
  if (!url) return null;
  try {
    const link = new URL(url);
    if (!/^https?:$/.test(link.protocol) || link.username || link.password) return null;
    for (const key of [...link.searchParams.keys()]) {
      if (/^(api[_-]?key|key|access_token)$/i.test(key)) return null;
      if (/^(utm_|fbclid|gclid)/i.test(key)) link.searchParams.delete(key);
    }
    return link.href;
  } catch { return null; }
}

function horizon(now: Date) {
  return easternInstant(dayKey(addDays(localDay(now), 60)))!;
}

function calendarGuide(events: EventRow[], now: Date, weekend: boolean): LocalGuide {
  const { start, until } = weekend ? getDateRange('weekend', now) : { start: now, until: horizon(now) };
  const seen = new Set<string>();
  const listings = events.filter(e => e.status === 'approved' && Number.isFinite(Date.parse(e.start_time))
    && (!e.end_time || Date.parse(e.end_time) > Date.parse(e.start_time))
    && overlaps(e, start, until) && (weekend || (e.price_type === 'free' && !e.price_min && !e.price_max))
    && !!e.title?.trim() && !!e.location_name?.trim() && !!safeUrl(ticketLink(e)))
    .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time) || a.title.localeCompare(b.title, 'en'))
    .filter(e => {
      // A city listing sometimes duplicates an organizer's listing under a different URL.
      const instant = Date.parse(e.start_time);
      const keys = [instant + identity(e.title), instant + safeUrl(ticketLink(e))!];
      if (keys.some(key => seen.has(key))) return false;
      keys.forEach(key => seen.add(key));
      return true;
    }).slice(0, 18);

  const entries: GuideEntry[] = listings.map(e => ({
    title: cleanStoryText(e.title),
    group: Date.parse(e.start_time) < +start ? 'Already underway' : eventDate(e.start_time, false, true),
    href: '/events/' + encodeURIComponent(e.slug || e.id), detail: cleanStoryText(e.short_description || e.description).slice(0, 320),
    address: [e.location_name, e.location_address].filter(Boolean).join(' · '),
    date: Date.parse(e.start_time) < +start && e.end_time
      ? 'Through ' + eventDate(e.end_time) : eventTime(e),
    external: safeUrl(ticketLink(e)), directions: directions(e), price: e.price_type === 'free' && (e.price_min || e.price_max) ? 'Check admission' : eventPrice(e) || 'Check admission',
    image: safeUrl(e.image_url), rating: null, reviews: null,
  }));
  const first = listings[0];
  const free = listings.filter(e => e.price_type === 'free' && !e.price_min && !e.price_max);
  const closest = listings.find(e => Date.parse(e.start_time) >= +start);
  const questions: QA[] = [];
  if (closest) questions.push({
    question: weekend ? 'What starts next this weekend?' : 'When is the next free event?',
    answer: `${closest.title} is at ${closest.location_name} on ${eventDate(closest.start_time, false, true)}. The listed time is ${eventTime(closest)} Eastern.`,
  });
  if (weekend && listings.length) questions.push({
    question: 'Which events list free admission?',
    answer: free.length ? list(free.map(e => e.title)) + '. Check the organizer’s page for registration requirements.'
      : 'None of these listings explicitly offer free admission. Try the free filter on the event calendar for other dates.',
  });
  if (!weekend) questions.push({
    question: 'Does free admission mean I can just show up?',
    answer: 'An event can require registration even if there’s no charge. Open the event website to check the reservation deadline, age limits and parking costs.',
  });
  const repeatVenue = listings.find(e => listings.some(other => other !== e && other.location_name === e.location_name));
  if (repeatVenue) questions.push({
    question: 'Which venue has more than one event?',
    answer: `${repeatVenue.location_name} hosts ${list(listings.filter(e => e.location_name === repeatVenue.location_name)
      .map(e => e.title + ' (' + eventDate(e.start_time) + ')'))}.`,
  });

  const title = weekend ? 'Things to do in Jacksonville this weekend' : 'Free things to do in Jacksonville';
  const firstDay = first ? eventDate(first.start_time) : '';
  const ending = eventDate(new Date(+until! - 1).toISOString());
  const description = weekend
    ? `Plan your Jacksonville weekend through ${ending} with local events, start times, admission details, maps and direct booking links.`
    : `Find free Jacksonville events through ${ending}, with dates, venues, directions and direct links to registration.`;
  let summary = 'No upcoming listings with confirmed details match these dates yet. Check the full event calendar for more options.';
  if (first) {
    const sibling = listings.slice(1).find(e => e.location_name === first.location_name
      && jacksonvilleDay(e.start_time) === jacksonvilleDay(first.start_time));
    const alternative = listings.find(e => e.location_name !== first.location_name && Date.parse(e.start_time) >= +start);
    if (Date.parse(first.start_time) < +start) {
      summary = `${first.title} is underway at ${first.location_name}.`;
    } else if (sibling && !first.end_time && !sibling.end_time) {
      summary = `${first.location_name} has two options on ${firstDay}. See ${first.title} at ${eventTime(first)} or ${sibling.title} at ${eventTime(sibling)}.`;
    } else {
      summary = `${first.title} is at ${first.location_name} on ${firstDay}.`;
    }
    if (alternative) {
      summary += ` Another option is ${alternative.title} at ${alternative.location_name} on ${eventDate(alternative.start_time)}.`;
    }
  }
  return {
    slug: GUIDE_SLUGS[weekend ? 0 : 1], title, category: weekend ? 'This weekend' : 'Free admission',
    kind: 'event', description, summary, entries, questions,
    updatedAt: latestChange(listings), image: entries.find(e => e.image)?.image ?? null,
    noindex: entries.length < 2,
    methodology: (weekend
      ? 'This guide covers Friday through Sunday in Jacksonville, including events still underway.'
      : 'This guide covers the next 60 calendar days. Only listings that explicitly state free admission qualify.')
      + ' Times are Eastern. Each listing links to a public event or booking page. Check there for changes before leaving.',
    more: weekend ? '/events?date=weekend' : '/events?price=free',
  };
}

const cafe = /\b(coffee(?:house)?|caf[eé]|starbucks|espresso)(?![a-z])/i;
const placeGuides = [
  {
    slug: GUIDE_SLUGS[2], title: 'Jacksonville restaurants by neighborhood', category: 'Dining',
    noun: 'restaurants', source: 'restaurants', match: (place: Business) => !cafe.test(place.name),
    tip: 'Choosing a dinner stop before a show? Compare the address with the venue first. A shared ZIP code doesn’t guarantee a short walk.',
  },
  {
    slug: GUIDE_SLUGS[3], title: 'Coffee shops and cafés around Jacksonville', category: 'Coffee & cafés',
    noun: 'coffee shops and cafés', source: 'restaurants', match: (place: Business) => cafe.test(place.name),
    tip: 'Some cafés serve a full breakfast, while others focus on drinks. Check the menu and seating before arranging a group meetup.',
  },
  {
    slug: GUIDE_SLUGS[4], title: 'Jacksonville gyms and fitness centers', category: 'Fitness',
    noun: 'gyms and fitness centers', source: 'fitness', match: () => true,
    tip: 'Try the trip at the time you plan to exercise. Ask the location about guest passes, class schedules and fees before committing to a membership.',
  },
];

function directoryGuide(config: typeof placeGuides[number], places: Business[], areas: Area[]): LocalGuide {
  const seen = new Set<string>();
  const selected = places.filter(p => p.category === config.source && config.match(p)
    && p.status === 'active' && !!p.name?.trim() && !!p.slug && /^\d+\s+\S/.test(p.address || '')
    && /^32[02]\d{2}$/.test(p.zip_code || '') && (p.rating || 0) >= 4 && (p.review_count || 0) >= 50)
    .sort((a, b) => b.rating! - a.rating! || b.review_count! - a.review_count! || a.name.localeCompare(b.name, 'en'))
    .filter(p => {
      const key = identity(p.name);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 18);
  const zipTotals = new Map<string, number>();
  selected.forEach(p => zipTotals.set(p.zip_code!, (zipTotals.get(p.zip_code!) || 0) + 1));
  const byArea = [...selected].sort((a, b) =>
    zipTotals.get(b.zip_code!)! - zipTotals.get(a.zip_code!)! || a.zip_code!.localeCompare(b.zip_code!));
  const entries: GuideEntry[] = byArea.map(p => {
    const vicinity = areas.filter(a => a.zip_codes?.includes(p.zip_code!)).map(a => a.name).sort().join(' / ');
    return {
      title: p.name, group: vicinity ? vicinity + ' · ' + p.zip_code : 'ZIP ' + p.zip_code,
      href: '/businesses/' + encodeURIComponent(p.slug), detail: cleanStoryText(p.short_description || p.description).slice(0, 220),
      address: businessAddress(p), external: safeUrl(p.website), directions: mapsUrl(p, true),
      price: p.price_level ? '$'.repeat(p.price_level) : null, rating: p.rating, reviews: p.review_count,
      image: safeUrl(p.cover_image_url), date: null,
    };
  });
  const leader = selected[0];
  const mostReviewed = [...selected].sort((a, b) => b.review_count! - a.review_count!)[0];
  const questions: QA[] = [];
  let summary = 'This guide needs more local listings. You can still explore the business directory.';
  if (leader) {
    const half = Math.floor(selected.length / 2);
    const median = (selected[half].rating! + selected[Math.floor((selected.length - 1) / 2)].rating!) / 2;
    summary = selected.length === 1 ? `${leader.name} has ${count(leader.review_count!)} reviews and a ${leader.rating!.toFixed(1)} rating in the directory.`
      : `Compare ${selected.length} ${config.noun} across ${zipTotals.size} ZIP ${zipTotals.size === 1 ? 'code' : 'codes'}. ${mostReviewed.name} has the most reviews in this group at ${count(mostReviewed.review_count!)}. Its listed rating is ${mostReviewed.rating!.toFixed(1)}.`;
    const top = selected.filter(p => p.rating === leader.rating);
    questions.push({
      question: 'Which location has the highest listed rating?',
      answer: top.length > 1 ? `${list(top.map(p => p.name))} share the top rating of ${leader.rating!.toFixed(1)} out of 5.`
        : `${leader.name} has a ${leader.rating!.toFixed(1)} rating from ${count(leader.review_count!)} reviews in the directory.`,
    }, {
      question: 'How do the ratings compare?',
      answer: `The median for these ${selected.length} listings is ${Number(median.toFixed(2))} out of 5. Review counts range from ${count(Math.min(...selected.map(p => p.review_count!)))} to ${count(mostReviewed.review_count!)}. Check both numbers when comparing locations.`,
    });
    const cluster = byArea.filter(p => p.zip_code === byArea[0].zip_code);
    if (cluster.length > 1) questions.unshift({
      question: 'Where can I compare several options nearby?',
      answer: `ZIP code ${cluster[0].zip_code} has ${cluster.length} listings in this guide, including ${cluster[0].name} and ${cluster[1].name}. Open directions for the exact route.`,
    });
  }
  return {
    slug: config.slug, title: config.title, category: config.category, kind: 'place',
    description: `Compare Jacksonville-area ${config.noun} by ZIP code, rating and review count. See street addresses, directions and individual listings.`,
    entries, summary, questions, updatedAt: latestChange(selected), image: entries.find(e => e.image)?.image ?? null,
    noindex: entries.length < 5 || zipTotals.size < 2,
    methodology: 'We compare up to 18 directory listings with a numbered address, a rating of at least 4.0 and 50 or more reviews. We keep one location per name, favoring rating and then review count. ZIP codes approximate neighborhoods. ' + config.tip,
    more: '/businesses?category=' + config.source,
  };
}

// Pure input-to-page transformation. No generated claims, network calls or writes.
export function buildGuides(events: EventRow[], businesses: Business[], areas: Area[], now: Date): LocalGuide[] {
  const weekend = calendarGuide(events, now, true);
  const free = calendarGuide(events, now, false);
  if (weekend.entries.length === free.entries.length && weekend.entries.every((e, i) => e.href === free.entries[i].href)) {
    free.noindex = true;
  }
  return [weekend, free, ...placeGuides.map(config => directoryGuide(config, businesses, areas))];
}

let publicClient: ReturnType<typeof createClient<Database>> | undefined;

export async function loadGuides(): Promise<LocalGuide[]> {
  // Keep account storage and private sessions out of shared server-rendered pages.
  const db = publicClient ??= createClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: '904news-public-guides' },
  });
  const now = new Date();
  const since = now.toISOString();
  const [events, businesses, areas] = await Promise.all([
    db.from('events').select('*').eq('status', 'approved').lt('start_time', horizon(now).toISOString())
      .or(`start_time.gte.${since},end_time.gt.${since}`).order('start_time').limit(500),
    db.from('businesses').select(PUBLIC_BUSINESS_COLUMNS).eq('status', 'active')
      .gte('rating', 4).gte('review_count', 50).order('review_count', { ascending: false }).limit(500),
    db.from('neighborhoods').select('id,name,slug,zip_codes'),
  ]);
  if (events.error && businesses.error) throw events.error;
  return buildGuides([...(events.data ?? []), ...eventPicks], (businesses.data ?? []).map(sanitizeBusiness), areas.data ?? [], now);
}

export function guideSchema(guide?: LocalGuide, guides: LocalGuide[] = []) {
  const site = 'https://904news.com';
  const index = site + '/guides';
  const url = guide ? index + '/' + guide.slug : index;
  const { title, description } = guide || GUIDE_INDEX;
  const breadcrumbs = [{ title: '904News', url: site }, { title: GUIDE_INDEX.title, url: index }];
  if (guide) breadcrumbs.push({ title, url });
  const items = guide?.entries ?? guides.filter(g => !g.noindex).map(g => ({ title: g.title, href: '/guides/' + g.slug }));
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: title, description,
    ...(guide?.image ? { image: guide.image } : {}),
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((page, i) => ({ '@type': 'ListItem', position: i + 1, name: page.title, item: page.url })),
    },
    mainEntity: {
      '@type': 'ItemList', numberOfItems: items.length,
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem', position: i + 1, name: item.title.replace(/[<>]/g, ''), url: site + item.href,
      })),
    },
  };
}
