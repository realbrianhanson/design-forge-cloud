import { addDays, endOfMonth, format, parseISO, startOfWeek } from 'date-fns';
import type { Tables } from '@/integrations/supabase/types';
import { EASTERN, easternInstant, jacksonvilleDay } from '../../supabase/functions/_shared/jacksonville.ts';

export { EASTERN, easternInstant, jacksonvilleDay };
export type EventRow = Tables<'events'>;
export type DateFilter = 'all' | 'today' | 'weekend' | 'week' | 'month' | 'tomorrow';

export const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');
export const localDay = (instant: Date | string = new Date()) => parseISO(jacksonvilleDay(instant));

export function getDateRange(filter: DateFilter, now = new Date()) {
  const today = localDay(now);
  const monday = startOfWeek(today, {weekStartsOn: 1});
  let start = now;
  let until: Date | null = null;
  switch (filter) {
    case 'tomorrow':
      start = easternInstant(dayKey(addDays(today, 1)))!;
      until = addDays(today, 2);
      break;
    case 'today':
      until = addDays(today, 1);
      break;
    case 'weekend': {
      // On Saturday and Sunday, continue the current weekend.
      const friday = easternInstant(dayKey(addDays(monday, 4)))!;
      if (friday > start) start = friday;
      until = addDays(monday, 7);
      break;
    }
    case 'week':
      until = addDays(monday, 7);
      break;
    case 'month':
      until = addDays(endOfMonth(today), 1);
  }
  return { start, until: until ? easternInstant(dayKey(until)) : null };
}

export function overlaps(event: EventRow, start: Date, until?: Date | null) {
  const begins = Date.parse(event.start_time);
  return (begins >= +start || (event.end_time && Date.parse(event.end_time) > +start)) && (!until || begins < +until);
}

export function eventDate(instant: string, spanish = false, full = false) {
  return new Intl.DateTimeFormat(spanish ? 'es-US' : 'en-US', {
    timeZone: EASTERN, month: full ? 'long' : 'short', day: 'numeric',
    weekday: full ? 'long' : 'short', year: full ? 'numeric' : undefined,
  }).format(new Date(instant));
}

export function eventTime(event: EventRow, spanish = false) {
  const fmt = new Intl.DateTimeFormat(spanish ? 'es-US' : 'en-US', {
    timeZone: EASTERN, hour: 'numeric', minute: '2-digit', hour12: true,
  });
  const start = new Date(event.start_time);
  if (!event.end_time) return fmt.format(start);
  const end = new Date(event.end_time);
  const otherDay = jacksonvilleDay(start) !== jacksonvilleDay(end);
  if (allDay(event)) return (spanish ? 'Todo el día' : 'All day') + (otherDay ? ' – ' + eventDate(event.end_time, spanish) : '');
  return fmt.format(start) + ' – ' + (otherDay ? eventDate(event.end_time, spanish) + ' ' : '') + fmt.format(end);
}

export function allDay(event: EventRow) {
  return event.end_time && +easternInstant(jacksonvilleDay(event.start_time))! === Date.parse(event.start_time)
    && +easternInstant(jacksonvilleDay(event.end_time), '23:59:59')! === Date.parse(event.end_time);
}

export function eventPrice(e: EventRow, spanish = false) {
  if (e.price_type === 'free') return spanish ? 'Gratis' : 'Free';
  if (e.price_type === 'donation') return spanish ? 'Donación' : 'Donation';
  if (e.price_min != null) {
    if (e.price_max != null && e.price_max !== e.price_min) return `$${e.price_min}–$${e.price_max}`;
    return (e.price_max == null ? (spanish ? 'Desde ' : 'From ') : '') + '$' + e.price_min;
  }
  if (e.price_type === 'paid') return spanish ? 'De pago' : 'Paid';
  return null;
}

export function venueQuery(e: EventRow) {
  if (e.location_address) return e.location_address;
  const name = e.location_name?.trim();
  if (!name || /^(?:jacksonville(?:,? (?:fl|florida))?|online|virtual(?: event)?|tba|tbd)$/i.test(name)) return '';
  return name + ', Jacksonville, FL';
}

export function directions(e: EventRow) {
  const venue = venueQuery(e);
  return venue ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(venue) : null;
}

export function ticketLink(e: EventRow) {
  if (!e.ticket_url) return null;
  try {
    const url = new URL(e.ticket_url);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export const EVENT_CATEGORIES: Record<string, [string, string]> = {
  music: ['Music', 'Música'], sports: ['Sports', 'Deportes'], family: ['Family', 'Familia'],
  food: ['Food & drink', 'Gastronomía'], arts: ['Arts', 'Arte'], community: ['Community', 'Comunidad'],
  business: ['Business', 'Negocios'], nightlife: ['Nightlife', 'Vida nocturna'], government: ['Government', 'Gobierno'],
};
