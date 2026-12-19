// Run with bun test tests/events.test.ts
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { parseEvents } from '../supabase/functions/fetch-city-events/parse.ts';
import { getDateRange, easternInstant, jacksonvilleDay, type EventRow } from '../src/lib/eventTime.ts';
import { eventInstants, eventSubmissionSchema } from '../src/lib/eventValidation.ts';
import { createCalendar, googleCalendarUrl } from '../src/lib/calendarExport.ts';

test('Jacksonville date boundaries follow daylight saving changes', () => {
  assert.equal(jacksonvilleDay('2027-01-06T00:30:00Z'), '2027-01-05');
  assert.equal(easternInstant('2027-03-14', '02:30'), null);
  assert.equal(easternInstant('2027-03-14', '03:30')?.toISOString(), '2027-03-14T07:30:00.000Z');
  const spring = getDateRange('weekend', new Date('2027-03-11T15:00:00Z'));
  assert.equal(spring.start.toISOString(), '2027-03-12T05:00:00.000Z');
  assert.equal(spring.until?.toISOString(), '2027-03-15T04:00:00.000Z');
  const fall = getDateRange('weekend', new Date('2027-11-05T03:00:00Z'));
  assert.equal(fall.start.toISOString(), '2027-11-05T04:00:00.000Z');
  assert.equal(fall.until?.toISOString(), '2027-11-08T05:00:00.000Z');
});

test('The city importer isolates adjacent entries, decodes entities and skips unknown times', () => {
  const card = (id: string, clock: string, date: string) => `
    <div class="eventItemBox">
      <span class="endDate">${date}</span>
      <a href="/special-events/${id}" class="listTextTitle">Dance &amp; music</a>
      <span class="listTextTime">${clock}</span>
      <div class="sliderAddressLinkText">At Hall ${id}</div>
    </div>`;
  const parsed = parseEvents(card('a','7 - 9:30AM','January 15, 2027')
    + card('b','7:30 PM','January 05, 2027') + card('c','TBA','July 04, 2027'));
  assert.deepEqual(parsed.map(e => e.startTime), ['2027-01-15T12:00:00.000Z','2027-01-06T00:30:00.000Z', null]);
  assert.equal(parsed[1].title, 'Dance & music');
  assert.equal(parsed[1].location, 'Hall b');
  assert.equal(parsed[1].price, null);
});

test('Online listings validate time, duration and public links without requiring a venue', () => {
  const year = new Date().getUTCFullYear() + 1;
  const data = {title: 'Local talk', category: 'community', description: 'Talk', isVirtual: true,
    virtualEventUrl: 'https://example.org/register', organizerName: 'Test', startDate: `${year}-07-03`, startTime:'18:00'};
  const valid = eventSubmissionSchema.parse(data);
  assert.equal(eventInstants(valid).start?.toISOString(), `${year}-07-03T22:00:00.000Z`);
  assert.equal(eventSubmissionSchema.safeParse({...data, isVirtual:false}).success, false);
  assert.equal(eventSubmissionSchema.safeParse({...data, startTime:''}).success, false);
  assert.equal(eventSubmissionSchema.safeParse({...data, endTime:'17:00'}).success, false);
  assert.equal(eventSubmissionSchema.safeParse({...data, virtualEventUrl:'mailto:person@example.org'}).success, false);
});

test('Calendar exports encode UTC, all-day dates, stable IDs and escaped multi-line values', () => {
  const show = {id:'fixture', title:'Class, dance; ☀\nX-OTHER:test'.repeat(8), start_time:'2027-01-05T19:30:00-05:00'} as EventRow;
  const allDay = {...show, id:'all-day', start_time:'2027-02-03T05:00:00Z', end_time:'2027-02-04T04:59:59Z'};
  const calendar = createCalendar([show, allDay]);
  assert.match(calendar,/UID:fixture@904news.com/);
  assert.ok(calendar.includes('DTSTART;VALUE=DATE:20270203\r\nDTEND;VALUE=DATE:20270204\r\n'));
  assert.ok(calendar.includes('DTSTART:20270106T003000Z'));
  assert.ok(calendar.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.ok(!calendar.includes('\nX-OTHER:'));
  assert.equal(new URL(googleCalendarUrl(allDay)).searchParams.get('dates'), '20270203/20270204');
});
