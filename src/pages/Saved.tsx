import { useState } from 'react';
import { ArrowRight, Bookmark, Search } from 'lucide-react';
import { Link, useSearchParams } from '@/lib/navigation';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';
import { SaveStory } from '@/components/article/SaveStory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSavedStories, useSavedPreviews } from '@/hooks/useSavedStories';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { cleanStoryText, storyCategory } from '@/lib/storyPresentation';

export default function Saved() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const es = language === 'es';
  const [params] = useSearchParams();
  const deviceOnly = !!user && params.get('scope') === 'device';
  const { ids, hasDeviceStories, account, loading, error, retry } = useSavedStories(deviceOnly);
  const previews = useSavedPreviews(ids);
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLocaleLowerCase();
  const title = es ? 'Artículos guardados' : 'Saved stories';
  const matches = ids.filter(id => {
    if (!query) return true;
    const item = previews.data?.get(id);
    return item && [cleanStoryText(item.title), item.source_name, storyCategory(item.category, language)]
      .join(' ').toLocaleLowerCase().includes(query);
  });

  return (
    <Layout>
      <SEO title={title} url="/saved" noindex />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
        <header className="border-b-2 border-primary pb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h1 className="font-editorial text-4xl font-bold sm:text-5xl">{title}</h1>
            <nav className="flex flex-wrap gap-4 text-sm font-semibold text-accent">
              <Link to="/businesses?saved=1" className="inline-flex items-center gap-1 hover:underline">
                {es ? 'Lugares guardados' : 'Saved places'} <ArrowRight className="size-4" />
              </Link>
              <Link to="/events?view=saved" className="inline-flex items-center gap-1 hover:underline">
                {es ? 'Eventos guardados' : 'Saved events'} <ArrowRight className="size-4" />
              </Link>
            </nav>
          </div>
          <p className="mt-2 text-sm">
            {account ? (es ? 'Sincronizados con tu cuenta.' : 'Synced to your account.')
              : (es ? 'Estos artículos se guardan en este navegador.' : 'These stories are saved in this browser.')}
            {user && (hasDeviceStories || deviceOnly) && (
              <Link className="ml-2 font-semibold text-accent hover:underline" to={deviceOnly ? '/saved' : '/saved?scope=device'}>
                {deviceOnly ? (es ? 'Ver mi cuenta' : 'View account saves')
                  : (es ? 'Ver artículos del dispositivo' : 'View device saves')}
              </Link>
            )}
          </p>
          {ids.length > 0 && (
            <label className="relative mt-5 block">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input type="search" value={filter} onChange={event => setFilter(event.target.value)}
                className="pl-10" aria-label={t.news.searchArticles}
                placeholder={es ? 'Buscar por titular, medio o sección' : 'Find a headline, source or section'} />
            </label>
          )}
        </header>
        {loading || previews.isLoading ? (
          <div className="pt-6"><ArticleCardSkeleton variant="horizontal" /></div>
        ) : error || previews.isError ? (
          <div className="py-10 text-center" role="alert">
            <p>{es ? 'No se pudieron cargar los artículos.' : 'Your saved stories could not be loaded.'}</p>
            <Button className="mt-4" onClick={() => error ? retry() : previews.refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>
          </div>
        ) : !ids.length ? (
          <div className="mx-auto max-w-sm py-16 text-center">
            <Bookmark className="mx-auto size-9 text-accent" strokeWidth={1.5} />
            <h2 className="mt-4 font-editorial text-3xl">{es ? 'Lee cuando quieras' : 'Read it later'}</h2>
            <p className="mt-2">{es ? 'Usa el marcador en cualquier noticia para encontrarla aquí.' : 'Tap the bookmark on a story to keep it here for later.'}</p>
            <Button className="mt-6" asChild><Link to="/news">{t.news.latestNews} <ArrowRight /></Link></Button>
          </div>
        ) : !matches.length ? (
          <div className="py-12 text-center">
            <p>{t.news.noArticles}</p>
            <Button variant="link" onClick={() => setFilter('')}>{es ? 'Borrar búsqueda' : 'Clear search'}</Button>
          </div>
        ) : (
          <div className="divide-y">
            {matches.map(id => {
              const article = previews.data?.get(id);
              return article ? (
                <ArticleCard key={id} article={article} variant="horizontal" className="py-6" deviceOnly={deviceOnly} />
              ) : (
                <div key={id} className="flex items-center justify-between py-5">
                  <p>{es ? 'Este artículo ya no está disponible.' : 'This story is no longer available.'}</p>
                  <SaveStory article={{ id }} deviceOnly={deviceOnly} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
