import { Link, useNavigate, useSearchParams } from '@/lib/navigation';
import { ArrowLeft, ArrowRight, Search as SearchIcon } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { BrowseLinks, PartialSearchError, ResultLink } from '@/components/search/SearchResults';
import { useLanguage } from '@/hooks/useLanguage';
import { pageSize, resultTypes, searchLimit, searchPath, useSearch, useSearchLabels, type SearchTab } from '@/hooks/useSearch';
import { cn } from '@/lib/utils';

const tabs: SearchTab[] = ['all', 'article', 'event', 'business', 'neighborhood'];

export default function Search() {
  const { language, t } = useLanguage();
  const es = language === 'es';
  const labels = useSearchLabels();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = (params.get('q') || '').slice(0, searchLimit);
  const type = resultTypes.find(tab => tab === params.get('type')) ?? 'all';
  const pageParam = Number(params.get('page'));
  const page = type !== 'all' && Number.isSafeInteger(pageParam) && pageParam > 0 && pageParam <= 10000 ? pageParam : 1;
  const { data, ready, isLoading, isFetching, refetch } = useSearch(query, type, page);
  const total = data?.count || 0;
  const pages = Math.ceil(total / pageSize);
  const title = es ? 'Buscar en 904News' : 'Search 904News';
  const needsFirstPage = page > 1 && !total;
  return (
    <Layout>
      <SEO title={query ? `${title} · ${query}` : title} url={searchPath(query, type, page)} noindex />
      <div className="container-news max-w-5xl py-8 sm:py-12">
        <h1 className="mb-6 font-editorial text-4xl font-bold sm:text-5xl">{title}</h1>
        <form role="search" className="flex items-center gap-3 rounded-sm border border-primary/40 px-4 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent"
          onSubmit={e => { e.preventDefault(); navigate(searchPath(query.trim(), type), { replace: true }); }}>
          <SearchIcon aria-hidden className="h-5 w-5 shrink-0 text-accent" />
          <input
            type="search" aria-label={t.common.search} value={query} maxLength={searchLimit}
            onChange={e => navigate(searchPath(e.target.value, type), { replace: true })}
            placeholder={es ? 'Tema, lugar o código postal' : 'Topic, place or ZIP code'}
            className="min-w-0 grow bg-transparent py-4 text-lg focus:outline-none"
            autoFocus={!query}
          />
        </form>
        <nav aria-label={es ? 'Filtrar resultados' : 'Filter results'} className="mt-5 flex flex-wrap gap-x-3 border-b sm:gap-x-6">
          {tabs.map(tab => (
            <Link key={tab} to={searchPath(query, tab)} aria-current={tab === type ? 'page' : undefined}
              className={cn('border-b-2 border-transparent py-3 text-[13px] font-semibold hover:text-accent sm:text-sm', tab === type ? 'border-accent text-accent' : 'text-muted-foreground')}>
              {labels[tab]}
            </Link>
          ))}
        </nav>
        {!ready && <>
          {query.trim() && <p className="pt-6 text-sm">{es ? 'Escribe al menos dos caracteres.' : 'Enter at least two characters.'}</p>}
          <BrowseLinks />
        </>}
        <div role="status" className="mt-5 text-sm text-muted-foreground">
          {isLoading ? (es ? 'Buscando…' : 'Searching…') : data && total > 0 ? (
            <span>{total.toLocaleString(language)} {es ? (total === 1 ? 'resultado' : 'resultados') : (total === 1 ? 'result' : 'results')}
              {type !== 'all' && pages > 1 && ` · ${es ? 'Página' : 'Page'} ${page} / ${pages}`}</span>
          ) : null}
        </div>
        {data && <PartialSearchError types={data.unavailable} retry={() => refetch()} busy={isFetching} />}
        {data && !total && (!data.unavailable.length || needsFirstPage) && (
          <div className="py-10">
            <h2 className="font-editorial text-2xl font-bold">{needsFirstPage ? (es ? 'Página no disponible' : 'Page unavailable') : (es ? 'No hay coincidencias' : 'No matches')}</h2>
            <p className="mt-2 text-sm">{es ? 'Prueba otro nombre, lugar o código postal.' : 'Try a different name, place or ZIP code.'}</p>
            {type !== 'all' && <Link to={searchPath(query)} className="mt-4 inline-block font-medium text-accent hover:underline">{es ? 'Buscar en todas las secciones' : 'Search all sections'}</Link>}
          </div>
        )}
        {data?.groups.map(group => group.results.length > 0 && (
          <section key={group.type} className="mt-7">
            {type === 'all' && (
              <div className="flex items-center justify-between gap-3 border-b border-primary pb-2">
                <h2 className="font-editorial text-2xl font-bold">{labels[group.type]} <span className="text-base text-muted-foreground">({group.count})</span></h2>
                {group.count > group.results.length && (
                  <Link to={searchPath(query, group.type)} className="flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
                    {t.common.viewAll}<ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            )}
            <div className="divide-y">
              {group.results.map(item => <ResultLink key={item.id} result={item} query={query} />)}
            </div>
          </section>
        ))}
        {type !== 'all' && data && (pages > 1 || needsFirstPage) && (
          <nav className="mt-4 flex justify-between border-t py-5 text-sm font-semibold text-accent">
            {page > 1 && <Link to={searchPath(query, type, needsFirstPage ? 1 : page - 1)} className="flex items-center gap-2 hover:underline">
              <ArrowLeft className="h-4 w-4" />{needsFirstPage ? (es ? 'Primera página' : 'First page') : (es ? 'Anterior' : 'Previous')}
            </Link>}
            {page < pages && <Link to={searchPath(query, type, page + 1)} className="ml-auto flex items-center gap-2 hover:underline">
              {es ? 'Siguiente' : 'Next'}<ArrowRight className="h-4 w-4" />
            </Link>}
          </nav>
        )}
      </div>
    </Layout>
  );
}
