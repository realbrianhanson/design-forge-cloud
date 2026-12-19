// Check exactly what a crawler sees with JavaScript off. Use an alternate
// origin to test a production build before release, retaining public canonicals.
import { strict as assert } from 'node:assert';

const publicUrl = 'https://904news.com';
const origin = process.argv[2] || publicUrl;
async function get(path, expected = 200) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(45_000) });
  assert.equal(response.status, expected, path + ' status ' + response.status);
  return response.text();
}

const [map, rss, robots] = await Promise.all([get('/sitemap.xml'), get('/feed.xml'), get('/robots.txt')]);
assert(robots.includes('Sitemap: ' + publicUrl + '/sitemap.xml'));
assert(map.includes('<urlset ') && rss.includes('<rss ') && rss.includes('<item>'));
const links = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].replaceAll('&amp;', '&'));
assert.equal(links.length, new Set(links).size, 'Duplicate sitemap entries');
assert(links.every(link => link.startsWith(publicUrl + '/') && !/^\/(admin|auth|search|settings|profile|saved)/.test(new URL(link).pathname)));
console.log(links.length, 'sitemap entries,', rss.match(/<item>/g).length, 'RSS items');

const paths = ['/', '/news', '/neighborhoods', '/briefings', '/guides', '/topics'];
for (const section of ['news', 'briefings', 'guides', 'topics', 'events', 'businesses', 'neighborhoods']) {
  const url = links.find(u => u.startsWith(publicUrl + '/' + section + '/') && !u.endsWith('/crime'));
  if (url) paths.push(url.slice(publicUrl.length));
}
const titles = new Set();
for (let i = 0; i < paths.length; i += 3) {
  await Promise.all(paths.slice(i, i + 3).map(async path => {
    const html = await get(path);
    const head = html.split('</head>')[0];
    const titlesHere = [...head.matchAll(/<title>(.*?)<\/title>/g)];
    assert.equal(titlesHere.length, 1, path + ' missing or duplicate title');
    const title = titlesHere[0][1];
    assert(title && !titles.has(title), path + ' reused title');
    titles.add(title);
    assert.equal((head.match(/rel="canonical"/g) || []).length, 1, path + ' canonical count');
    assert(head.includes('href="' + publicUrl + path + '"'), path + ' wrong canonical');
    assert(head.includes('name="description"') && head.includes('property="og:image"'), path + ' missing metadata');
    assert(!head.includes('noindex') && /<h1[ >]/.test(html), path + ' content unavailable');
    const schema = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)];
    for (const item of schema) JSON.parse(item[1]);
    if (['/', '/topics', '/guides', '/briefings'].includes(path) || path.startsWith('/news/')) {
      assert(schema.length, path + ' missing structured data');
    }
    console.log('OK', path);
  }));
}
const missing = await get('/guides/nonexistent-904news-qa', 404);
assert(missing.includes('noindex'), 'Missing pages must not be indexed');
console.log('Verified server HTML, structured data and 404 handling');
