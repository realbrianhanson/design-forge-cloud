import { addDays, format } from 'date-fns';
import { allDay, localDay, ticketLink, type EventRow } from './eventTime.ts';

function timestamp(date: Date) {
  return date.toISOString().replace(/-|:|\.\d{3}/g, '');
}

function calendarInfo(event: EventRow) {
  const start = new Date(event.start_time);
  const end = event.end_time ? new Date(event.end_time) : null;
  const isAllDay = allDay(event);
  return {
    isAllDay,
    start: isAllDay ? format(localDay(start), 'yyyyMMdd') : timestamp(start),
    end: isAllDay ? format(addDays(localDay(end!), 1), 'yyyyMMdd') : end && end > start ? timestamp(end) : '',
    location: [event.location_name, event.location_address].filter(Boolean).join(', '),
    description: [event.description?.slice(0, 500), ticketLink(event)].filter(Boolean).join('\n\n'),
  };
}

export function googleCalendarUrl(event: EventRow) {
  const info = calendarInfo(event);
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: event.title, location: info.location, details: info.description,
    dates: info.start + '/' + (info.end || info.start),
  });
  return 'https://calendar.google.com/calendar/render?' + params;
}

function escapeText(value: string) {
  return value.replace(/([\\;,])/g, '\\$1').replace(/\r\n?|\n/g, '\\n');
}

function fold(line: string) {
  const encoder = new TextEncoder();
  let column = 0;
  let result = '';
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (column + size > 75) {
      result += '\r\n ';
      column = 1;
    }
    result += character;
    column += size;
  }
  return result;
}

export function createCalendar(events: EventRow[]) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//904News//Jacksonville Events//EN',
    ...events.flatMap(event => {
      const info = calendarInfo(event);
      const kind = info.isAllDay ? ';VALUE=DATE:' : ':';
      return [
        'BEGIN:VEVENT', `UID:${escapeText(event.id)}@904news.com`, 'DTSTAMP:' + timestamp(new Date()),
        'DTSTART' + kind + info.start, info.end && 'DTEND' + kind + info.end,
        'SUMMARY:' + escapeText(event.title),
        info.location && 'LOCATION:' + escapeText(info.location),
        info.description && 'DESCRIPTION:' + escapeText(info.description),
        'END:VEVENT',
      ];
    }),
    'END:VCALENDAR',
  ].filter(Boolean).map(fold).join('\r\n') + '\r\n';
}

export function downloadCalendar(events: EventRow[]) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([createCalendar(events)], {type: 'text/calendar;charset=utf-8'}));
  a.download = events.length === 1 ? `${events[0].slug || events[0].id}.ics` : '904news-events.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
