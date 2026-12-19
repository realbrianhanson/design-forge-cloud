// Run with bun test tests/localGuides.test.ts
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildGuides, guideSchema } from '../src/lib/localGuides';
import type { EventRow } from '../src/lib/eventTime';
import type { Business } from '../src/lib/publicBusiness';

const saturday = new Date('2026-12-19T15:00:00Z');
const performance = {
  id: 'test-show', title: 'Sample performance', status: 'approved',
  location_name: 'Jacksonville, FL', start_time: '2026-12-19T18:00:00Z',
  ticket_url: 'https://example.org/show', price_type: 'free',
} as EventRow;
const place = {
  name: 'Example Restaurant', slug: 'example', status: 'active', category: 'restaurants', address: '123 Test Street',
  city: 'Jacksonville', zip_code: '32204', rating: 4.8, review_count: 240, website: 'https://example.org',
} as Business;

test('Weekend updates use the Jacksonville clock, preserve ongoing events and clear past listings', () => {
  const sundayNight = { ...performance, id: 'sunday', start_time: '2026-12-21T04:30:00Z' };
  const monday = { ...performance, id: 'monday', start_time: '2026-12-21T05:00:00Z' };
  const ongoing = { ...performance, id: 'ongoing', start_time: '2026-12-19T14:00:00Z', end_time: '2026-12-19T20:00:00Z' };
  const events = [monday, sundayNight, performance, ongoing];
  const [weekend] = buildGuides(events, [], [], saturday);
  assert.deepEqual(weekend.entries.map(e => e.href), ['/events/ongoing', '/events/test-show', '/events/sunday']);
  assert.equal(weekend.noindex, false);
  const [next] = buildGuides(events, [], [], new Date(monday.start_time));
  assert.equal(next.entries.length, 0);
  assert.equal(next.noindex, true);
});

test('Guide entries require a public link, approval and distinct performances. Free listings require clear admission terms.', () => {
  const events = [
    performance, { ...performance, id: 'duplicate', ticket_url: 'https://example.org/another-page' },
    { ...performance, id: 'draft', status: 'pending', title: 'Draft' },
    { ...performance, id: 'fee', price_min: 10, title: 'Fee', ticket_url: 'https://example.org/fee' },
    { ...performance, id: 'unknown', price_type: null, title: 'Unknown', ticket_url: 'https://example.org/unknown' },
    { ...performance, id: 'private', ticket_url: 'https://example.org/secret?api_key=private', title: 'Private' },
  ];
  const [weekend, free] = buildGuides(events, [], [], saturday);
  assert.equal(weekend.entries.length, 3);
  assert.deepEqual(free.entries.map(e => e.href), ['/events/test-show']);
  assert.equal(free.noindex, true);
  assert.equal(guideSchema(undefined, [weekend, free]).mainEntity.numberOfItems, 1);
});

test('Place guides keep one branch per name, separate cafés, exclude incomplete addresses and group shared ZIP codes', () => {
  const places = [
    place,
    { ...place, slug: 'second-location', rating: 4.4 },
    { ...place, name: 'Coffee Shop', slug: 'coffee-shop' },
    { ...place, name: 'No number', address: 'Main Street' },
    { ...place, name: 'Incomplete', review_count: 1 },
    { ...place, name: 'Draft', status: 'pending' },
  ];
  const areas = ['Riverside', 'Downtown'].map(name => ({ id: name, name, slug: name, zip_codes: ['32204'] }));
  const guides = buildGuides([], places, areas, saturday);
  assert.equal(guides[2].entries.length, 1);
  assert.equal(guides[2].entries[0].group, 'Downtown / Riverside · 32204');
  assert.equal(guides[2].entries[0].href, '/businesses/example');
  assert.equal(guides[3].entries[0].href, '/businesses/coffee-shop');
  assert.equal(guides.every(g => g.noindex), true);
  assert.deepEqual(JSON.parse(JSON.stringify(guides)), guides);
});
