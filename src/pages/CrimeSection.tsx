import { Link } from '@/lib/navigation';
import { ArrowRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';
import { DailyCrimeDigest } from '@/components/crime/DailyCrimeDigest';
import { OfficialCrimeMap, SafetyContacts } from '@/components/crime/SafetyResources';
import { useInfiniteArticles } from '@/hooks/useArticles';
import { useCrimeIncidents } from '@/hooks/useCrimeData';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';

export default function CrimeSection() {
  const { t, language } = useLanguage();
  const es = language === 'es';
  const reports = useCrimeIncidents({
    dateRange: 'week', categories: ['violent', 'property', 'other'], incidentTypes: [],
  });
  const feed = useInfiniteArticles('crime', 10);
  const articles = feed.data?.pages.flatMap(page => page.articles) ?? [];

  return (
    <Layout>
      <SEO title={t.categories.crimeSafety} description="Jacksonville public safety news, official crime and crash maps, and local contacts." url="/news/crime" />
      <div className="container-news py-8 md:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-primary pb-5 mb-6">
          <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight">{t.categories.crimeSafety}</h1>
          <Link to="/crime" className="inline-flex gap-2 items-center text-sm font-semibold text-accent hover:underline">
            {es ? 'Mapas y reportes' : 'Maps and reports'} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(310px,1fr)] gap-8 lg:gap-12">
          <section aria-label={t.news.latestNews}>
            {feed.isLoading ? Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="mb-6"><ArticleCardSkeleton variant="horizontal" /></div>
            )) : (
              <div className="divide-y">
                {articles.map(article => (
                  <div key={article.id} className="py-6 first:pt-0"><ArticleCard article={article} variant="horizontal" /></div>
                ))}
              </div>
            )}
            {feed.isError ? (
              <div role="status" className="py-5">
                <p>{es ? 'No se pudieron cargar las noticias.' : 'We couldn’t load the coverage.'}</p>
                <Button variant="outline" className="mt-3" onClick={() => feed.isFetchNextPageError ? feed.fetchNextPage() : feed.refetch()}>
                  {es ? 'Reintentar' : 'Try again'}
                </Button>
              </div>
            ) : !feed.isLoading && !articles.length ? (
              <p className="py-6">{t.news.noArticles}</p>
            ) : feed.hasNextPage && (
              <Button variant="outline" className="w-full" onClick={() => feed.fetchNextPage()} disabled={feed.isFetchingNextPage}>
                {feed.isFetchingNextPage ? t.news.loading : t.news.loadMore}
              </Button>
            )}
          </section>
          <aside className="space-y-8 lg:border-l lg:pl-8">
            <OfficialCrimeMap />
            {!!reports.data?.length && <DailyCrimeDigest />}
            <SafetyContacts />
          </aside>
        </div>
      </div>
    </Layout>
  );
}
