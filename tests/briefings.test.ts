// Run with bun test tests/briefings.test.ts
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildBriefings, loadBriefing } from '../src/lib/briefings';
import { cleanStoryText } from '../src/lib/storyPresentation';

const now = new Date('2026-12-19T15:00:00Z');
const base = {
  id: 'river', slug: 'river', category: 'local_news', title: 'Jacksonville riverwalk project enters final phase',
  source_name: 'Example source', source_url: 'https://example.org/news/river?utm_source=rss',
  published_at: '2026-12-18T16:00:00Z', updated_at: '2026-12-18T18:00:00Z', image_url: null,
  ai_summary: 'The next phase starts on Monday.', local_impact: ['The next phase starts on Monday.', 'The walkway will stay open.'],
};
const second = {
  ...base, id: 'school', slug: 'school', category: 'education', source_url: 'https://example.org/school',
  title: 'Duval school board changes its meeting schedule', ai_summary: 'Meetings now take place on Tuesdays.',
};
const third = {
  ...base, id: 'sports', slug: 'sports', category: 'sports', source_url: 'https://example.org/sports',
  title: 'Jaguars announce revised kickoff time', ai_summary: 'The game will begin at noon.',
};

test('Jacksonville issues need three distinct, sourced stories with enrichment', () => {
  assert.equal(buildBriefings([base, second], now).length, 0);
  assert.equal(buildBriefings([base, second, { ...third, ai_summary: null }], now).length, 0);
  assert.equal(buildBriefings([base, second, { ...third, source_url: 'javascript:alert(1)' }], now).length, 0);
  assert.equal(buildBriefings([base, second, { ...third, source_url: 'https://example.org/news/river#section' }], now).length, 0);
  assert.equal(buildBriefings([base, second, { ...third, title: 'UPDATE: Jacksonville riverwalk project enters its final phase' }], now).length, 0);
  const [edition] = buildBriefings([base, second, third], now);
  assert.equal(edition.slug, '2026-12-18');
  assert.equal(edition.stories[0].sourceUrl, 'https://example.org/news/river');
  assert.equal(edition.stories[0].impact, 'The walkway will stay open.');
  assert.deepEqual(JSON.parse(JSON.stringify(edition)), edition);
});

test('Reports are grouped by Eastern time and future reports stay out', async () => {
  const days = (published_at: string) => buildBriefings([base, second, { ...third, published_at }], now);
  assert.equal(days('2026-12-19T04:59:59Z').length, 1);
  assert.equal(days('2026-12-19T05:00:00Z').length, 0);
  assert.equal(buildBriefings([base, second, third], new Date('2026-12-18T15:00:00Z')).length, 0);
  assert.equal(await loadBriefing('2026-02-30'), null);
  assert.equal(await loadBriefing('2099-01-01'), null);
  assert.equal(await loadBriefing('not-a-date'), null);
});

test('Feed cleanup removes boilerplate and preserves human-readable punctuation', () => {
  assert.equal(cleanStoryText('Roads &amp; bridges &#8212; <b>today</b>. The post Roads appeared first on Example.'), 'Roads & bridges — today.');
  assert.equal(cleanStoryText('Apples &amp; oranges [&#8230;]'), 'Apples & oranges…');
});
