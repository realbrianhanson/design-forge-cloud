import { easternInstant } from '../_shared/jacksonville.ts';

export const SOURCE_URL = 'https://events.jacksonville.gov/all-events/events';

function classify(title: string) {
  if (/\b(5k|run|race|marathon|triathlon|cycling|sports?|athletic)\b/i.test(title)) return 'sports';
  if (/\b(kids|family|youth|children|camp)\b/i.test(title)) return 'family';
  if (/\b(concert|music|jazz|blues|symphony|quartet|cello|orchestra)\b/i.test(title)) return 'music';
  if (/\b(art|arts|museum|gallery|exhibit|theatre|theater|show|film|movie|dance|zouk)\b/i.test(title)) return 'arts';
  if (/\b(food|wine|beer|taste|culinary|brewery|restaurant)\b/i.test(title)) return 'food';
  if (/\b(business|networking|conference|expo|seminar|workshop)\b/i.test(title)) return 'business';
  return 'community';
}

function decode(raw = '') {
  const named: Record<string, string> = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>' };
  return raw.replace(/&(#[0-9]+|#x[\da-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (!entity.startsWith('#')) return named[entity] ?? match;
    const point = Number(entity.slice(1).replace(/^x/i, '0x'));
    return point <= 0x10ffff ? String.fromCodePoint(point) : match;
  }).replace(/\s+/g, ' ').trim();
}

function field(block: string, className: string) {
  const match = block.match(new RegExp(`class=["']${className}["'][^>]*>([^<]*)<`, 'i'));
  return decode(match?.[1]);
}

function localDate(first: string, last: string) {
  const months = 'January February March April May June July August September October November December'.split(' ');
  const end = last.match(/^(\w+) (\d{1,2}),? (20\d\d)$/);
  const start = first ? first.match(/^(\w+) (\d{1,2})(?:,? (20\d\d))?$/) : end;
  if (!start || !end) return null;
  const month = months.indexOf(start[1]);
  if (month < 0 || !months.includes(end[1])) return null;
  const year = start[3] || Number(end[3]) - Number(month > months.indexOf(end[1]));
  return `${year}-${String(month + 1).padStart(2, '0')}-${start[2].padStart(2, '0')}`;
}

function localTime(value: string) {
  // A range such as "7 - 9:30AM" starts at 7, not 9:30.
  const match = value.match(/^(\d{1,2})(?::(\d\d))?\s*(?:[-–]\s*\d{1,2}(?::\d\d)?\s*)?(AM|PM)\b/i);
  if (!match || Number(match[1]) > 12 || Number(match[1]) < 1) return null;
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return String(hour).padStart(2, '0') + ':' + (match[2] || '00');
}

export function parseEvents(html: string) {
  const seen = new Set<string>();
  // Bound extraction to one event so an adjacent card's photo or date can never bleed in.
  return html.split(/<div\s+class=["']eventItemBox["'][^>]*>/i).slice(1).flatMap(block => {
    const path = decode(block.match(/<a\s+[^>]*href="(\/(?:all-events\/events|special-events)\/[^"]+)"[^>]*class="listTextTitle"/i)?.[1]);
    const title = field(block, 'listTextTitle');
    if (!path || !title || seen.has(path)) return [];
    seen.add(path);
    const first = field(block, 'startDate');
    const last = field(block, 'endDate');
    const timeText = field(block, 'listTextTime');
    const day = localDate(first, last);
    const time = localTime(timeText);
    const start = day && time ? easternInstant(day, time) : null;
    const photo = decode(block.match(/background-image\s*:\s*url\(['"]([^'"]+)['"]\)/i)?.[1]);
    const price = field(block, 'listCornerTextFontStretch').toLowerCase();
    return [{
      title,
      category: classify(title),
      externalId: 'coj-events:' + path.slice(1).replaceAll('/', '-'),
      url: new URL(path, SOURCE_URL).href,
      dateText: [first, last].filter(Boolean).join(' – '),
      timeText,
      startTime: start?.toISOString() ?? null,
      location: field(block, 'sliderAddressLinkText').replace(/^At /, '') || null,
      price: price === 'free' ? 'free' : price === 'on sale' ? 'paid' : null,
      imageUrl: photo.startsWith('/getmedia/') ? new URL(photo, SOURCE_URL).href : null,
    }];
  });
}
