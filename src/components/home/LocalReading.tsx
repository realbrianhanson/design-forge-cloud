import { BookOpen, CalendarDays, Newspaper, Utensils, ArrowUpRight } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { useLanguage } from '@/hooks/useLanguage';
import { SectionHeader } from './SectionHeader';

export function LocalReading() {
  const es = useLanguage().language === 'es';
  const links = [
    { icon: BookOpen, title: es ? 'El resumen diario' : 'Jacksonville daily briefing', href: '/briefings' },
    { icon: CalendarDays, title: es ? 'Este fin de semana' : 'This weekend in Jacksonville', href: '/guides/this-weekend-in-jacksonville' },
    { icon: Utensils, title: es ? 'Restaurantes por zona' : 'Restaurants by neighborhood', href: '/guides/jacksonville-restaurants-by-neighborhood' },
    { icon: Newspaper, title: es ? 'Temas de actualidad' : 'Follow a local story', href: '/topics' },
  ];
  return (
    <section className="mt-9 border-t pt-7">
      <SectionHeader title={es ? 'Guías locales' : 'Around the 904'} viewAllLink="/guides" viewAllText={es ? 'Ver guías' : 'All guides'}/>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map(({icon: Icon, title, href}) => (
          <Link key={href} to={href} className="group flex min-h-24 items-center gap-3 rounded-md bg-[#eef6f3] px-5 py-4 hover:bg-[#e0f2ed]">
            <Icon size={23} className="shrink-0 text-accent"/>
            <span className="flex-1 font-editorial text-lg font-bold leading-tight text-primary">{title}</span>
            <ArrowUpRight size={16} className="shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"/>
          </Link>
        ))}
      </div>
    </section>
  );
}
