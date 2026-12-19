import { Link } from '@/lib/navigation';
import { ArrowUp } from 'lucide-react';
import { Wordmark } from './Wordmark';
import { useSections } from './useSections';

export function Footer() {
  const { es, news, city, community } = useSections();
  return (
    <footer className="bg-primary pb-24 pt-12 text-white md:pb-8">
      <div className="container-news">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="col-span-2 md:col-span-1">
            <Link to="/"><Wordmark inverted /></Link>
            <p className="mt-4 max-w-[260px] text-sm leading-relaxed text-white/75">
              {es ? 'Noticias, eventos y negocios de Jacksonville y la costa noreste de Florida.' : 'Local reporting from across Jacksonville, plus events and businesses around the First Coast.'}
            </p>
          </div>
          {[news, city, community].map((links, i) => (
            <nav key={links[0].href}>
              <h2 className="mb-4 text-base font-bold text-white">{[es ? 'Secciones' : 'Sections', 'Jacksonville', es ? 'Comunidad' : 'Community'][i]}</h2>
              {links.map(({label, href}) => <Link key={href} to={href} className="mb-2.5 block w-fit text-sm text-white/75 hover:text-white hover:underline">{label}</Link>)}
            </nav>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-5 text-sm text-white/75">
          <div className="flex flex-wrap gap-4">
            <span>© {new Date().getFullYear()} 904News</span>
            <a href="/feed.xml">RSS</a>
            <Link to="/privacy">{es ? 'Privacidad' : 'Privacy'}</Link>
            <Link to="/terms">{es ? 'Normas' : 'Community guidelines'}</Link>
          </div>
          <button className="flex items-center gap-2 hover:text-white" onClick={() => window.scrollTo({ top: 0 })}>
            {es ? 'Volver arriba' : 'Back to top'} <ArrowUp size={16}/>
          </button>
        </div>
      </div>
    </footer>
  );
}
