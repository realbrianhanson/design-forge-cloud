import { Link, useNavigate, useSearchParams } from '@/lib/navigation';
import { ArrowRight, Newspaper, Bookmark, CalendarDays, CloudSun, Loader2, MapPin, Search } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';
import { NewsletterSignupForm } from '@/components/newsletter/NewsletterSignupForm';
import { Button } from '@/components/ui/button';
import { useInfiniteArticles, useTrendingArticles } from '@/hooks/useArticles';
import { searchLimit, searchPath } from '@/hooks/useSearch';
import { useLanguage } from '@/hooks/useLanguage';
import { storyCategory } from '@/lib/storyPresentation';
import { cn } from '@/lib/utils';

const categories = ['', 'local_news', 'crime', 'politics', 'business', 'sports', 'entertainment', 'weather', 'traffic'];
const path = (category: string) => category ? '/news?category=' + category : '/news';

export default function News() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const es = language === 'es';
  const requested = params.get('category')?.toLowerCase() || '';
  const category = requested === 'local' ? 'local_news' : categories.includes(requested) ? requested : '';
  const title = category ? storyCategory(category, language) : t.news.latestNews;
  const feed = useInfiniteArticles(category);
  const { data: trending = [] } = useTrendingArticles();
  const stories = feed.data?.pages.flatMap(page => page.articles) ?? [];
  const unique = [...new Map(stories.map(story => [story.id, story])).values()];

  return (
    <Layout>
      <SEO title={es ? title : (category ? 'Jacksonville ' + title.toLowerCase() : 'Latest Jacksonville news')}
        description={es ? t.news.stayInformed : 'Read ' + (category ? title.toLowerCase() : 'local reporting') + ' from Jacksonville and Northeast Florida, with summaries and links to the original publishers.'}
        url={category === 'crime' ? '/news/crime' : path(category)} noindex={!!category && !feed.isLoading && !unique.length} />
      <div className="container-news py-7 md:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-primary pb-5">
          <h1 className="font-editorial text-4xl font-bold sm:text-5xl">{title}</h1>
          <form
            role="search"
            className="flex w-full items-center gap-2 rounded-sm border border-primary/30 focus-within:border-accent sm:w-72"
            onSubmit={event => {
              event.preventDefault();
              const query = String(new FormData(event.currentTarget).get('q') || '').trim();
              navigate(searchPath(query, 'article'));
            }}
          >
            <input name="q" type="search" aria-label={t.news.searchArticles} maxLength={searchLimit}
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 outline-none" placeholder={t.news.searchArticles} />
            <button type="submit" aria-label={t.common.search} className="grid size-11 place-items-center text-accent hover:bg-muted"><Search size={19} /></button>
          </form>
        </header>
        <nav aria-label={es ? 'Secciones de noticias' : 'News sections'} className="mb-6 flex flex-wrap items-center gap-x-5 border-b sm:gap-x-6">
          <select className="min-h-12 min-w-0 max-w-[56%] bg-transparent text-sm font-semibold text-accent lg:hidden"
            aria-label={es ? 'Filtrar por sección' : 'Filter by section'}
            value={category} onChange={event => navigate(path(event.target.value))}>
            {categories.map(section => (
              <option key={section} value={section}>
                {section ? storyCategory(section, language) : es ? 'Todas las secciones' : 'All sections'}
              </option>
            ))}
          </select>
          {categories.map(section => (
            <Link key={section} to={path(section)} aria-current={section === category ? 'page' : undefined}
              className={cn('hidden border-b-[3px] border-transparent py-3 text-sm font-semibold transition-colors hover:text-accent lg:block',
                section === category ? 'border-accent text-accent' : 'text-muted-foreground')}>
              {section ? storyCategory(section, language) : t.news.all}
            </Link>
          ))}
          <Link to="/briefings" className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent hover:underline">
            {es ? 'Resumen diario' : 'Daily briefing'} <ArrowRight size={16} />
          </Link>
        </nav>
        <div className="grid gap-9 lg:grid-cols-[minmax(0,2.1fr)_minmax(300px,1fr)] lg:gap-10">
          <section aria-label={title} aria-busy={feed.isFetching}>
            {feed.isLoading ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="mb-6"><ArticleCardSkeleton variant="horizontal" /></div>
            )) : (
              <div className="divide-y">
                {unique.map(article => (
                  <ArticleCard key={article.id} article={article} variant="horizontal" className="py-6 first:pt-0" />
                ))}
              </div>
            )}
            {feed.isError ? (
              <div className="py-8" role="alert">
                <p>{es ? 'No pudimos cargar las noticias.' : 'We couldn’t load the news.'}</p>
                <Button variant="outline" className="mt-3" onClick={() => feed.isFetchNextPageError ? feed.fetchNextPage() : feed.refetch()}>
                  {es ? 'Reintentar' : 'Try again'}
                </Button>
              </div>
            ) : !feed.isLoading && !unique.length ? (
              <div className="py-8" role="status">
                <h2 className="font-editorial text-3xl font-bold">{t.news.noArticles}</h2>
                <p className="mt-2">{category ? t.news.noArticlesCategory.replace('{category}', title) : t.news.noArticlesGeneral}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {category && <Button asChild><Link to="/news">{t.news.latestNews}</Link></Button>}
                  {es && <Button variant="outline" onClick={() => setLanguage('en')}>Ver noticias en inglés</Button>}
                  {!category && !es && <Button variant="outline" onClick={() => feed.refetch()}>Refresh</Button>}
                </div>
              </div>
            ) : feed.hasNextPage && (
              <Button variant="outline" onClick={() => feed.fetchNextPage()} disabled={feed.isFetchingNextPage} className="min-h-12 w-full">
                {feed.isFetchingNextPage ? <><Loader2 className="animate-spin" />{t.news.loading}</> : t.news.loadMore}
              </Button>
            )}
          </section>
          <aside className="min-w-0 space-y-8 lg:border-l lg:pl-8">
            {trending.length > 0 && (
              <section>
                <h2 className="border-b-2 border-primary pb-3 font-editorial text-3xl font-bold">
                  {es ? 'Lo más leído de la semana' : 'Most read this week'}
                </h2>
                <ol className="divide-y">
                  {trending.map((story, i) => (
                    <li key={story.id} className="flex gap-4 py-4">
                      <span aria-hidden className="font-editorial text-3xl font-bold leading-none text-accent">{i + 1}</span>
                      <ArticleCard article={story} variant="compact" showImage={false} />
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <NewsletterSignupForm variant="card" source="news" />
            <section>
              <h2 className="border-b-2 border-primary pb-3 font-editorial text-2xl font-bold">{es ? 'Explora Jacksonville' : 'Explore Jacksonville'}</h2>
              <div className="divide-y">
                {[
                  { to: '/topics', title: es ? 'Temas de actualidad' : 'Story trackers', Icon: Newspaper },
                  { to: '/saved', title: es ? 'Artículos guardados' : 'Saved stories', Icon: Bookmark },
                  { to: '/neighborhoods', title: t.nav.neighborhoods, Icon: MapPin },
                  { to: '/events', title: t.nav.events, Icon: CalendarDays },
                  { to: '/weather', title: t.weather.title, Icon: CloudSun },
                ].map(({ to, title, Icon }) => (
                  <Link key={to} to={to} className="flex items-center gap-3 py-4 text-sm font-semibold hover:text-accent">
                    <Icon size={18} className="text-accent" />{title} <ArrowRight className="ml-auto" size={16} />
                  </Link>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
