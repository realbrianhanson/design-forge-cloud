import { Link, useParams } from '@/lib/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { SaveStory } from '@/components/article/SaveStory';
import { StoryImage } from '@/components/StoryImage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import { loadBriefings, loadBriefing, type Briefing, type BriefingStory } from '@/lib/briefings';
import { storyCategory } from '@/lib/storyPresentation';

const site = 'https://904news.com';
const storyPath = (story: BriefingStory) => '/news/' + encodeURIComponent(story.slug);
const issuePath = (issue: Briefing) => '/briefings/' + issue.slug;
const dateLabel = (issue: Briefing, es: boolean) =>
  new Date(issue.slug + 'T12:00:00Z').toLocaleDateString(es ? 'es-US' : 'en-US', {
    timeZone: 'America/New_York', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

function Archive({ issues }: { issues: Briefing[] }) {
  const es = useLanguage().language === 'es';
  const title = es ? 'Resumen diario de Jacksonville' : 'Jacksonville daily briefing';
  const description = es
    ? 'Noticias de Jacksonville y la región, con resúmenes en inglés y enlaces a las fuentes originales.'
    : 'Catch up on news from Jacksonville and the First Coast with short summaries, local context and links to the original reporting.';
  return (
    <>
      <SEO title={title} description={description} url="/briefings" image={issues[0]?.image || undefined}
        structuredData={{
          '@context': 'https://schema.org', '@type': 'ItemList', name: title, description,
          itemListElement: issues.map((issue, i) => ({
            '@type': 'ListItem', position: i + 1, name: issue.title, url: site + issuePath(issue),
          })),
        }} />
      <header className="border-b-2 border-primary pb-6">
        <h1 className="font-editorial text-4xl font-bold sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-lg">{description}</p>
      </header>
      {!issues.length && (
        <div className="my-8">
          <p>{es ? 'No hay ediciones de los últimos 30 días.' : 'There are no editions from the last 30 days.'}</p>
          <Link to="/news" className="mt-3 inline-flex items-center gap-2 font-semibold text-accent hover:underline">
            {es ? 'Ver noticias' : 'See all news'} <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <div className="divide-y">
        {issues.map((issue, i) => (
          <Link key={issue.slug} to={issuePath(issue)} className="group grid items-center gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_2fr] sm:gap-7 sm:py-8">
            <StoryImage src={issue.image} alt="" priority={i === 0} className="aspect-[16/10] w-full rounded-sm bg-muted object-cover" />
            <div>
              <time dateTime={issue.slug} className="text-xs font-bold uppercase tracking-[0.09em] text-accent">
                {dateLabel(issue, es)}
              </time>
              <h2 lang="en" className="mt-2 font-editorial text-2xl font-bold leading-[1.12] tracking-tight transition-colors group-hover:text-accent sm:text-3xl">
                {issue.stories[0].title}
              </h2>
              <p lang="en" className="mt-2 line-clamp-2 text-[15px] leading-relaxed">{issue.stories[0].summary}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent group-hover:underline">
                {es ? 'Leer las ' + issue.stories.length + ' noticias' : 'Read all ' + issue.stories.length + ' stories'} <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <p className="border-t pt-4 text-sm">
        {es ? 'Se incluye una edición cuando hay al menos tres noticias distintas con resúmenes y fuentes.'
          : 'An edition appears once a day has at least three distinct reports with summaries and source links.'}
      </p>
    </>
  );
}

function Edition({ issue }: { issue: Briefing }) {
  const { language } = useLanguage();
  const es = language === 'es';
  const articles = issue.stories.map((story, i) => ({
    '@type': 'ListItem', position: i + 1,
    item: {
      '@type': 'NewsArticle', headline: story.title, description: story.summary,
      datePublished: story.publishedAt, url: site + storyPath(story), isBasedOn: story.sourceUrl,
      ...(story.image ? { image: story.image } : {}),
    },
  }));

  return (
    <>
      <SEO title={issue.title} description={issue.description} image={issue.image || undefined} url={issuePath(issue)}
        structuredData={{
          '@context': 'https://schema.org', '@type': 'CollectionPage', name: issue.title,
          description: issue.description, inLanguage: 'en-US', dateModified: issue.updatedAt,
          url: site + issuePath(issue), mainEntity: { '@type': 'ItemList', itemListElement: articles },
        }} />
      <header className="border-b-2 border-primary pb-6">
        <Link to="/briefings" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft size={16} /> {es ? 'Todas las ediciones' : 'All briefings'}
        </Link>
        <div className="mb-2 mt-5 text-sm font-bold uppercase tracking-widest text-accent">
          {es ? 'Resumen de Jacksonville' : 'Jacksonville briefing'}
        </div>
        <h1 className="font-editorial text-4xl font-bold leading-tight sm:text-5xl"><time dateTime={issue.slug}>{dateLabel(issue, es)}</time></h1>
        <p className="mt-3 max-w-2xl text-sm">{es
          ? 'Resúmenes y contexto local generados por IA en inglés. Consulta los enlaces a las fuentes originales para verificar los detalles.'
          : 'AI generated these summaries and local context. Each story links to the original reporting so you can check the details.'}</p>
      </header>
      <div className="divide-y">
        {issue.stories.map((story, i) => (
          <article key={story.id} className="grid items-start gap-3 py-7 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:gap-5 sm:py-9">
            <div aria-hidden className="hidden font-editorial text-3xl font-semibold leading-none text-accent sm:block">
              {String(i + 1).padStart(2, '0')}
            </div>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-widest text-accent">
                <Link to={'/news?category=' + encodeURIComponent(story.category)} className="hover:underline">{storyCategory(story.category, language)}</Link>
                <SaveStory article={story} className="-my-2 -mr-2" />
              </div>
              <h2 lang="en" className="mt-3 max-w-3xl font-editorial text-[1.7rem] font-bold leading-[1.13] tracking-tight sm:text-4xl">
                <Link className="hover:text-accent" to={storyPath(story)}>{story.title}</Link>
              </h2>
              {story.image && i === 0 && (
                <StoryImage src={story.image} alt={story.title} priority className="mt-5 aspect-[2/1] w-full rounded-sm bg-muted object-cover" />
              )}
              <div className="mt-4 max-w-[46rem]" lang="en">
                <p className="text-[17px] leading-relaxed text-foreground">{story.summary}</p>
                {story.impact && (
                  <p className="mt-4 border-l-[3px] border-accent pl-4 text-foreground">
                    <strong className="mb-1 block text-sm font-bold text-accent">Local impact</strong>{story.impact}
                  </p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
                <a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  {story.source} <ArrowUpRight size={16} />
                </a>
                <Link to={storyPath(story)} className="inline-flex items-center gap-1 hover:text-accent">
                  {es ? 'Más detalles' : 'More context'} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <nav className="flex flex-wrap justify-between gap-4 border-t-2 border-primary py-5 text-sm font-semibold text-accent">
        <Link to="/briefings" className="inline-flex items-center gap-2 hover:underline"><ArrowLeft size={16} /> {es ? 'Más ediciones' : 'More briefings'}</Link>
        <Link to="/news" className="inline-flex items-center gap-2 hover:underline">{es ? 'Últimas noticias' : 'Latest news'} <ArrowRight size={16} /></Link>
      </nav>
    </>
  );
}

export default function Briefings() {
  const { slug } = useParams();
  const es = useLanguage().language === 'es';
  const archive = useQuery({ queryKey: ['briefings'], queryFn: loadBriefings, enabled: !slug, staleTime: 5 * 60_000 });
  const issue = useQuery({ queryKey: ['briefing', slug], queryFn: () => loadBriefing(slug!), enabled: !!slug, staleTime: 5 * 60_000 });
  const query = slug ? issue : archive;
  return (
    <Layout>
      <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8 sm:py-12">
        {query.isLoading ? (
          <div className="space-y-5" aria-busy>
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="aspect-[2/1]" />
          </div>
        ) : query.error ? (
          <div role="alert">
            <p>{es ? 'No se pudo cargar el resumen.' : 'We couldn’t load the briefing.'}</p>
            <Button variant="outline" className="mt-4" onClick={() => query.refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>
          </div>
        ) : !slug ? <Archive issues={archive.data || []} />
          : issue.data ? <Edition issue={issue.data} /> : (
            <>
              <SEO title="Briefing unavailable" noindex />
              <h1 className="font-editorial text-4xl font-bold">{es ? 'No hay edición para esta fecha.' : 'No briefing for this date.'}</h1>
              <Link to="/briefings" className="mt-5 inline-flex items-center gap-2 font-semibold text-accent hover:underline">
                <ArrowLeft size={16} /> {es ? 'Todas las ediciones' : 'See available briefings'}
              </Link>
            </>
          )}
      </div>
    </Layout>
  );
}
