import { useEffect, useState } from 'react';
import { Link, useLocation } from '@/lib/navigation';
import { Bookmark, Cloud, CloudLightning, CloudRain, CloudSun, CloudFog, LogOut, Mail, Menu, Moon, Search, Sun, UserRound } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSearchModal } from '@/hooks/useSearchModal';
import { useCurrentWeather } from '@/hooks/useWeather';
import { LanguageToggle } from './LanguageToggle';
import { useSections } from './useSections';
import { Wordmark } from './Wordmark';
import { cn } from '@/lib/utils';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function Edition({ es }: { es: boolean }) {
  const { data } = useCurrentWeather();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  const timeZone = 'America/New_York';
  const hour = Number(now.toLocaleTimeString('en-US', { timeZone, hour: '2-digit', hourCycle: 'h23' }));
  const date = now.toLocaleDateString(es ? 'es-US' : 'en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone,
  });
  const current = data && data.temperature_f != null && data.updated_at &&
    Math.abs(now.getTime() - Date.parse(data.updated_at)) < 3 * 3_600_000;
  const sky = data?.conditions || '';
  const WeatherIcon = /storm|thunder/i.test(sky) ? CloudLightning : /rain|shower|drizzle/i.test(sky) ? CloudRain
    : /fog|mist|haze/i.test(sky) ? CloudFog : /partly|few cloud/i.test(sky) ? CloudSun
    : /cloud|overcast/i.test(sky) ? Cloud : hour < 7 || hour > 18 ? Moon : Sun;

  return <div className="flex items-center justify-between gap-2 text-[11.5px] sm:text-[13px] md:flex-col md:items-start md:gap-1">
    <span className="font-semibold first-letter:uppercase md:text-[14px]">{date}</span>
    <Link to="/weather" className="inline-flex items-center gap-1.5 hover:text-accent" aria-label={es ? 'Clima de Jacksonville' : 'Jacksonville weather'}>
      {current && <>
        <WeatherIcon className={cn('size-[17px]', WeatherIcon === Sun || WeatherIcon === CloudSun ? 'text-amber-600' : 'text-accent')} />
        <span className="font-bold">{Math.round(data.temperature_f!)}°F</span>
        <span aria-hidden className="text-slate-400">·</span>
      </>}
      <span className="text-muted-foreground">Jacksonville<span className="hidden sm:inline">, FL</span></span>
    </Link>
  </div>;
}

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { pathname, search } = useLocation();
  const { user, profile, signOut } = useAuth();
  const { openSearch } = useSearchModal();
  const { t, es, news, city, community } = useSections();
  const sections = [
    { label: es ? 'Portada' : 'Home', href: '/' },
    ...news.slice(1, 6), community[2], ...city.slice(0, 3), community[3], city[3]
  ];
  const menu = <button type="button" aria-label={t.common.openMenu} onClick={onMenuClick} className="-ml-2 grid size-10 shrink-0 place-items-center hover:text-accent">
    <Menu size={23} />
  </button>;
  const searchButton = <button type="button" onClick={openSearch} aria-label={t.common.search} title={t.common.search + ' (Ctrl / ⌘ K)'} className="-mr-2 grid size-10 shrink-0 place-items-center hover:text-accent">
    <Search size={21} />
  </button>;

  return (
    <>
      <a href="#main-content" className="sr-only z-50 bg-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:p-3">{es ? 'Ir al contenido' : 'Skip to content'}</a>
      <header className="bg-white">
        <div className="container-news grid grid-cols-[1fr_auto_1fr] items-center md:min-h-[100px] lg:min-h-[108px]">
          <div className="col-span-full border-b py-2 md:col-span-1 md:border-0 md:py-0"><Edition es={es}/></div>
          <div className="md:hidden">{menu}</div>
          <Link to="/" className="py-2.5 pb-3 text-center md:pb-4" aria-label="904News">
            <Wordmark className="text-[clamp(2.4rem,11vw,3rem)] md:text-[54px] lg:text-[68px]" />
          </Link>
          <div className="flex items-center justify-end gap-3 text-sm font-semibold lg:gap-5">
            <div className="hidden lg:block"><LanguageToggle /></div>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="hidden size-10 place-items-center rounded-full bg-accent/10 text-accent md:grid" aria-label={t.nav.profile}>
                  {(profile?.display_name || user.email || 'U').slice(0, 1).toUpperCase()}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="truncate px-2 py-1.5 text-xs text-muted-foreground">{user.email}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/profile"><UserRound size={16} className="mr-2"/>{t.nav.profile}</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void signOut()}><LogOut size={16} className="mr-2"/>{t.nav.signOut}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : <Link className="hidden hover:text-accent md:block" to="/auth/signin">{t.nav.signIn}</Link>}
            <Link to="/newsletter" className="hidden items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-white transition-colors hover:bg-primary md:flex">
              <Mail size={17} />{community[1].label}
            </Link>
            <div className="md:hidden">{searchButton}</div>
          </div>
        </div>
      </header>
      <div className="sticky top-0 z-40 border-y border-slate-300 bg-white">
        <div className="container-news flex items-center md:gap-6 lg:gap-8">
          <div className="hidden md:block">{menu}</div>
          <nav className="scrollbar-hide flex flex-1 items-stretch gap-[22px] overflow-x-auto whitespace-nowrap text-[14px] font-semibold xl:justify-between lg:gap-5 xl:text-[15px]" aria-label={es ? 'Secciones' : 'Sections'}>
            {sections.map((section, i) => {
              const active = section.href === pathname + search ||
                (pathname === '/news' && new URLSearchParams(search).get('category') === 'local' && i === 1) ||
                (i >= 6 && pathname.startsWith(section.href + '/'));
              return <Link to={section.href} key={section.href} aria-current={active ? 'page' : undefined}
                className={cn('relative flex h-[42px] items-center hover:text-accent md:h-[51px]',

                  active && 'text-accent after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-accent')}>
                {section.label}
              </Link>;
            })}
          </nav>
          <div className="hidden items-center gap-1 md:flex">
            <Link to="/saved" aria-label={community[0].label} title={community[0].label}
              className="grid size-10 place-items-center hover:text-accent">
              <Bookmark size={20} fill={pathname === '/saved' ? 'currentColor' : 'none'} />
            </Link>
            {searchButton}
          </div>
        </div>
      </div>
    </>
  );
}
