import { Link, useLocation } from '@/lib/navigation';
import { Bookmark, CalendarDays, Home, Newspaper, Menu } from 'lucide-react';
import { useSections } from './useSections';

export function BottomTabBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { pathname } = useLocation();
  const { es, news, city, community } = useSections();
  const tabs = [
    { icon: Home, label: es ? 'Inicio' : 'Home', href: '/' },
    { icon: Newspaper, ...news[0] },
    { icon: CalendarDays, ...city[0] },
    { icon: Bookmark, ...community[0] },
  ];

  return (
    <nav className="safe-area-bottom fixed inset-x-0 bottom-0 z-40 flex border-t bg-white text-[11px] font-semibold text-muted-foreground md:hidden" aria-label={es ? 'Accesos' : 'Shortcuts'}>
      {tabs.map(({icon: Icon, label, href}) => (
        <Link key={href} to={href} aria-current={(pathname === href || pathname.startsWith(href + '/')) ? 'page' : undefined}
          className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 aria-[current]:text-accent">
          <Icon size={20}/>{label}
        </Link>
      ))}
      <button onClick={onMenuClick} className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1">
        <Menu size={20}/>{es ? 'Menú' : 'Menu'}
      </button>
    </nav>
  );
}
