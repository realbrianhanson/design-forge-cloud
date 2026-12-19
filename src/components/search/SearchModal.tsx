import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from '@/lib/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useLanguage } from '@/hooks/useLanguage';
import { getResultPath, searchLimit, searchPath, useSearch } from '@/hooks/useSearch';
import { BrowseLinks, PartialSearchError, ResultLink } from './SearchResults';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      {isOpen && <SearchPanel onClose={onClose} />}
    </Dialog>
  );
}

function SearchPanel({ onClose }: Pick<SearchModalProps, 'onClose'>) {
  const { language, t } = useLanguage();
  const es = language === 'es';
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { data, ready, isLoading, isFetching, refetch } = useSearch(query);
  const hits = data?.groups.flatMap(group => group.results) || [];

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !ready) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      navigate(hits[active] ? getResultPath(hits[active]) : searchPath(query.trim()));
      onClose();
    } else if (hits.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? Math.min(active + 1, hits.length - 1) : Math.max(active - 1, -1);
      setActive(next);
      document.getElementById(`search-hit-${next}`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  return (
    <DialogContent
      onOpenAutoFocus={e => { e.preventDefault(); input.current?.focus(); }}
      className="top-[6dvh] flex max-h-[85dvh] w-[94vw] max-w-2xl translate-y-0 flex-col gap-0 rounded-md border-0 p-0 [&>button]:right-3 [&>button]:top-3 [&>button]:p-3"
    >
      <DialogTitle className="sr-only">{t.common.search} 904News</DialogTitle>
      <DialogDescription className="sr-only">{es ? 'Usa las flechas y pulsa Enter para abrir un resultado.' : 'Use the arrow keys and Enter to open a result.'}</DialogDescription>
      <div className="flex shrink-0 items-center gap-3 border-b px-5 py-4 pr-14">
        <Search aria-hidden className="h-5 w-5 shrink-0 text-accent" />
        <input ref={input} value={query} type="text" role="searchbox" maxLength={searchLimit} autoComplete="off"
          aria-label={t.common.search} enterKeyHint="search"
          placeholder={es ? 'Buscar en Jacksonville' : 'Search Jacksonville'}
          onChange={e => { setQuery(e.target.value); setActive(-1); }}
          onKeyDown={handleKeyDown} className="h-8 min-w-0 flex-1 text-lg outline-none" />
        {query && <button className="shrink-0 border-r py-1 pr-3 text-sm font-medium text-accent hover:underline"
          onClick={() => { setQuery(''); setActive(-1); input.current?.focus(); }}>
          {es ? 'Borrar' : 'Clear'}
        </button>}
      </div>
      <div className="min-h-0 overflow-y-auto">
        {!ready && <div className="px-5">
          {query.trim() && <p className="mt-4 text-sm">{es ? 'Escribe al menos dos caracteres.' : 'Enter at least two characters.'}</p>}
          <BrowseLinks onClose={onClose} />
        </div>}
        <div role="status" className="text-center text-sm text-muted-foreground">
          {isLoading && <div className="py-10">{es ? 'Buscando…' : 'Searching…'}</div>}
          {data && !data.count && !data.unavailable.length && <div className="p-8">{es ? 'Sin coincidencias. Prueba otro término.' : 'No matches. Try a different name, place or ZIP code.'}</div>}
          {hits.length > 0 && <span className="sr-only">{hits[active]?.title || `${data?.count} ${es ? 'resultados' : 'results'}`}</span>}
        </div>
        {data && <PartialSearchError types={data.unavailable} retry={() => refetch()} busy={isFetching} />}
        <div className="divide-y">
          {hits.map((result, i) => (
            <ResultLink key={result.type + result.id} result={result} compact active={i === active} index={i} query={query} onClose={onClose} />
          ))}
        </div>
      </div>
      {ready && <Link to={searchPath(query.trim())} onClick={onClose} className="flex shrink-0 items-center justify-between border-t px-5 py-4 text-sm font-semibold text-accent hover:underline">
        {es ? 'Ver todos los resultados' : 'View all results'} <ArrowRight className="h-4 w-4" />
      </Link>}
    </DialogContent>
  );
}
