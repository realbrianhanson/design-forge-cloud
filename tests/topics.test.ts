import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildTopics } from '../src/lib/topics';

const now = new Date('2026-12-19T19:00:00Z');
function report(id: string, title: string, published_at: string) {
  return {
    id, title, slug: 'story-' + id, published_at, source_url: 'https://example.org/' + id,
    excerpt: 'A report from the Jacksonville area about JTA and JEA.', image_url: null, source_name: 'Local source',
  };
}
const a = report('a', 'JTA proposes bus route changes', '2026-12-19T04:59:00Z');
const b = report('b', 'JTA leadership releases a statement', '2026-12-18T17:00:00Z');
const c = report('c', 'JTA votes on annual budget', '2026-12-19T05:01:00Z');

test('Headlines, source links and Jacksonville dates control eligibility', () => {
  assert.equal(buildTopics([a, b], now).length, 0);
  assert.equal(buildTopics([a, b, { ...c, published_at: a.published_at }], now).length, 0);
  assert.equal(buildTopics([a, b, { ...c, title: 'Agency votes on annual budget' }], now).length, 0);
  assert.equal(buildTopics([a, b, { ...c, source_url: 'javascript:invalid' }], now).length, 0);
  assert.equal(buildTopics([a, b, { ...c, source_url: a.source_url + '?utm_medium=rss' }], now).length, 0);
  assert.equal(buildTopics([a, b, { ...c, title: 'Update: ' + a.title }], now).length, 0);
});

test('Timeline links point to the publisher and local context, newest first', () => {
  const topics = buildTopics([a, b, c], now);
  assert.deepEqual(topics.map(t => t.slug), ['jta']);
  assert.deepEqual(topics[0].updates.map(u => u.id), ['c', 'a', 'b']);
  assert.equal(topics[0].updates[0].sourceUrl, c.source_url);
  assert.equal(topics[0].updates[0].href, '/news/story-c');
  assert.equal(topics[0].updatedAt, c.published_at);
});

test('Inactive timelines, future reports and old reports stay out', () => {
  assert.deepEqual(buildTopics([a, b, c], new Date('2027-01-18T19:00:00Z')), []);
  assert.deepEqual(buildTopics([a, b, { ...c, published_at: '2026-12-20T15:00:00Z' }], now), []);
  assert.deepEqual(buildTopics([a, b, { ...c, published_at: '2026-08-01T15:00:00Z' }], now), []);
});
