import { useLanguage } from '@/hooks/useLanguage';

export function useSections() {
  const { language, t } = useLanguage();
  const es = language === 'es';
  const news = [
    { label: t.nav.news, href: '/news' },
    { label: t.categories.localNews, href: '/news?category=local_news' },
    { label: t.categories.politics, href: '/news?category=politics' },
    { label: t.categories.business, href: '/news?category=business' },
    { label: t.categories.sports, href: '/news?category=sports' },
    { label: t.categories.entertainment, href: '/news?category=entertainment' },
    { label: t.categories.crimeSafety, href: '/news/crime' },
    { label: t.categories.traffic, href: '/news?category=traffic' },
  ];
  const city = [
    { label: t.nav.events, href: '/events' },
    { label: t.nav.neighborhoods, href: '/neighborhoods' },
    { label: es ? 'Directorio' : 'Directory', href: '/businesses' },
    { label: t.nav.weather, href: '/weather' },
    { label: es ? 'Mapa delictivo' : 'Crime map', href: '/crime' },
    { label: es ? 'Huracanes' : 'Hurricane center', href: '/weather/hurricane' },
  ];
  const community = [
    { label: es ? 'Guardados' : 'Saved', href: '/saved' },
    { label: es ? 'Boletín' : 'Newsletter', href: '/newsletter' },
    { label: es ? 'Resúmenes' : 'Daily briefings', href: '/briefings' },
    { label: es ? 'Guías' : 'Local guides', href: '/guides' },
    { label: es ? 'Temas de actualidad' : 'Story trackers', href: '/topics' },
    { label: es ? 'Enviar un evento' : 'Submit an event', href: '/events/submit' },
    { label: es ? 'Agregar un negocio' : 'List a business', href: '/businesses/add' },
    { label: es ? 'Sobre 904News' : 'About 904News', href: '/about' },
  ];
  return { es, t, news, city, community };
}
