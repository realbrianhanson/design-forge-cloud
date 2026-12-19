import { translations, type Language } from '@/lib/translations';
import { formatCategoryDisplay } from '@/lib/articleUtils';

const entities: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', mdash: '—', ndash: '–', hellip: '…',
};

// Feeds can contain escaped punctuation, markup, and a repeated WordPress footer.
// Treat the result as plain text everywhere, including headlines and alt text.
export function cleanStoryText(value?: string | null) {
  return (value || '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
      if (!code.startsWith('#')) return entities[code] ?? match;
      const point = Number(code.slice(1).replace(/^x/i, '0x'));
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    })
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s*The post\s+.*?appeared first on\b.*/i, '')
    .replace(/\s*\[(?:…|\.{3})\]\s*$/, '…')
    .trim();
}

export function storyCategory(category: string, language: Language = 'en') {
  const c = translations[language].categories;
  const labels: Record<string, string> = {
    local: c.localNews, local_news: c.localNews, crime: c.crimeSafety, politics: c.politics,
    business: c.business, entertainment: c.entertainment, sports: c.sports, weather: c.weather, traffic: c.traffic,
  };
  const normalized = (category || 'local_news').toLowerCase().replace(/\s+/g, '_');
  return Object.prototype.hasOwnProperty.call(labels, normalized) ? labels[normalized] : formatCategoryDisplay(normalized);
}

export function storyDate(value: string | Date | null | undefined, language: Language = 'en') {
  if (!value) return '';
  const date = new Date(value);
  const age = Date.now() - date.getTime();
  if (!Number.isFinite(age)) return '';
  if (age >= 0 && age < 86_400_000) {
    if (age < 60_000) return language === 'es' ? 'Ahora' : 'Just now';
    const minutes = Math.floor(age / 60_000);
    const number = minutes < 60 ? minutes : Math.floor(minutes / 60);
    if (language === 'es') return 'Hace ' + number + (minutes < 60 ? ' min' : ' h');
    return number + (minutes < 60 ? ' min ago' : ' hr ago');
  }
  return date.toLocaleDateString(language === 'es' ? 'es-US' : 'en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York',
  });
}
