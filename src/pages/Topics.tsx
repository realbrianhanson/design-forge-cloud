import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ArrowUpRight, ArrowUpDown } from 'lucide-react';
import { Link, useParams } from '@/lib/navigation';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { StoryImage } from '@/components/StoryImage';
import { loadTopics, TOPIC_METHODOLOGY, type LocalTopic } from '@/lib/topics';

type Update = LocalTopic['updates'][number];
const base = 'https://904news.com';
const indexTitle = 'Jacksonville story trackers';
const indexDescription = 'Follow a local story from one report to the next. Browse the timeline, compare coverage and read the original reporting.';
const action = 'inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-accent hover:underline underline-offset-4';
const heading = 'font-editorial text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl';
const path = (topic: LocalTopic) => '/topics/' + encodeURIComponent(topic.slug);
const dateFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });

function Published({ value }: { value: string }) {
  if (!Number.isFinite(Date.parse(value))) return null;
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

function sourceLink(value?: string | null) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { return; }
}

function schema(topics: LocalTopic[], topic?: LocalTopic) {
  const entries = topic
    ? topic.updates.map(update => ({ name: update.title, url: base + update.href }))
    : topics.map(item => ({ name: item.title, url: base + path(item) }));
  const trail = [{ name: '904News', item: base }, { name: indexTitle, item: base + '/topics' }];
  if (topic) trail.push({ name: topic.title, item: base + path(topic) });
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', inLanguage: 'en-US',
    name: topic?.title || indexTitle, description: topic?.description || indexDescription,
    url: base + (topic ? path(topic) : '/topics'),
    ...(topic?.image ? { image: topic.image } : {}),
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((entry, i) => ({ '@type': 'ListItem', position: i + 1, ...entry })),
    },
    mainEntity: {
      '@type': 'ItemList', numberOfItems: entries.length,
      itemListElement: entries.map((entry, i) => ({ '@type': 'ListItem', position: i + 1, ...entry })),
    },
  };
}

function TopicIndex({ topics }: { topics: LocalTopic[] }) {
  return <>
    <SEO title={indexTitle} description={indexDescription} url="/topics" noindex={!topics.length} structuredData={schema(topics)} />
    <header className="mb-9 max-w-4xl">
      <h1 className={heading}>{indexTitle}</h1>
      <p className="mt-4 max-w-2xl text-lg">{indexDescription}</p>
    </header>
    <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
      {topics.map((topic, i) => (
        <article key={topic.slug} className="flex min-w-0 flex-col border-t-2 border-primary pt-5">
          <Link to={path(topic)} className="group grow">
            {topic.image && <StoryImage src={topic.image} priority={i === 0} alt="" className="mb-4 aspect-[2/1] w-full rounded-sm object-cover" />}
            <div className="flex items-center justify-between gap-2 text-sm font-semibold text-accent">
              <span>{topic.updates.length} {topic.updates.length === 1 ? 'report' : 'reports'}</span>
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden />
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-bold leading-tight tracking-tight group-hover:underline">{topic.title}</h2>
            <p className="mb-5 mt-2 text-sm">{[...new Set(topic.updates.map(item => item.source))].join(' · ')}</p>
          </Link>
          <div className="border-t pt-3">
            <p className="mb-1 text-xs font-medium">Latest report · <Published value={topic.updates[0].publishedAt} /></p>
            <Link className="text-[15px] font-semibold leading-tight hover:text-accent hover:underline" to={topic.updates[0].href}>
              {topic.updates[0].title}
            </Link>
          </div>
        </article>
      ))}
    </div>
    {!topics.length && <p>There are no story timelines available yet.</p>}
    <section className="mt-10 border-t pt-5">
      <h2 className="text-base font-bold">How these timelines work</h2>
      <p className="mb-2 mt-2 max-w-3xl text-sm">{TOPIC_METHODOLOGY}</p>
      <Link to="/news" className={action}>Browse all local news <ArrowRight size={16} /></Link>
    </section>
  </>;
}

function TimelineEntry({ update, first }: { update: Update; first: boolean }) {
  const source = sourceLink(update.sourceUrl);
  return (
    <li className="relative ml-1 border-l border-slate-300 pb-8 pl-5 last:border-transparent sm:pl-8">
      <span aria-hidden className="absolute -left-[5px] top-1.5 size-[9px] rounded-full bg-accent ring-4 ring-white" />
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-accent">
        <Published value={update.publishedAt} />
        {update.source && <span className="text-muted-foreground">{update.source}</span>}
      </div>
      <article className="flex items-start gap-5 border-b pb-3">
        <div className="min-w-0 grow">
          <h3 className="font-editorial text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]">
            <Link to={update.href} className="hover:text-accent hover:underline">{update.title}</Link>
          </h3>
          {update.summary && update.summary !== update.title && <p className="mt-3 text-[15px] leading-relaxed text-foreground">{update.summary}</p>}
          <div className="mt-2 flex flex-wrap gap-x-5">
            <Link to={update.href} className={action}>Read story <ArrowRight size={15} /></Link>
            {source && <a href={source} className={action} target="_blank" rel="noopener noreferrer">
              Original report <ArrowUpRight size={15} />
            </a>}
          </div>
        </div>
        {update.image && <Link to={update.href} aria-hidden="true" tabIndex={-1} className="hidden w-[28%] shrink-0 sm:block">
          <StoryImage src={update.image} priority={first} alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
        </Link>}
      </article>
    </li>
  );
}

function Timeline({ topic, other }: { topic: LocalTopic; other: LocalTopic[] }) {
  const [oldest, setOldest] = useState(false);
  const [source, setSource] = useState('');
  const sources = [...new Set(topic.updates.map(item => item.source).filter(Boolean))];
  const active = sources.includes(source) ? source : '';
  const updates = topic.updates.filter(item => !active || item.source === active);
  if (oldest) updates.reverse();
  return <>
    <SEO title={topic.title} description={topic.description} url={path(topic)} image={topic.image || undefined} structuredData={schema([], topic)} />
    <Link to="/topics" className={action}><ArrowLeft size={16} /> All story trackers</Link>
    <header className="mb-9 mt-4 max-w-5xl">
      <h1 className={heading}>{topic.title}</h1>
      <p className="mt-4 max-w-3xl text-lg text-foreground sm:text-xl">{topic.introduction || topic.description}</p>
    </header>
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2.2fr)_minmax(285px,1fr)]">
      <section className="min-w-0 border-t-2 border-primary pt-4" aria-label="Story timeline">
        <h2 className="font-editorial text-3xl font-bold tracking-tight">Timeline</h2>
        <div className="mb-6 mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {sources.length > 1 && <select className="h-11 max-w-full rounded-sm border bg-white px-3 text-sm font-medium"
            aria-label="Filter by publication" value={active} onChange={e => setSource(e.target.value)}>
            <option value="">All publications</option>
            {sources.map(item => <option key={item} value={item}>{item}</option>)}
          </select>}
          {updates.length > 1 && <button type="button" className={action} onClick={() => setOldest(value => !value)}
            aria-label={oldest ? 'Sort newest first' : 'Sort oldest first'}>
            <ArrowUpDown size={15} />{oldest ? 'Oldest first' : 'Newest first'}
          </button>}
          <span role="status" className="text-sm text-muted-foreground sm:ml-auto">{updates.length} {updates.length === 1 ? 'report' : 'reports'}</span>
        </div>
        <ol>{updates.map((update, i) => <TimelineEntry key={update.id} update={update} first={i === 0} />)}</ol>
      </section>
      <aside className="min-w-0 space-y-8">
        {other.length > 0 && <nav className="border-t-2 border-primary pt-4" aria-label="More local timelines">
          <h2 className="mb-4 font-editorial text-2xl font-bold tracking-tight">More story trackers</h2>
          {other.map(item => <Link to={path(item)} key={item.slug} className="group flex items-center justify-between gap-3 border-t py-4">
            <div>
              <h3 className="font-editorial text-xl font-bold leading-tight group-hover:text-accent">{item.title}</h3>
              <p className="mt-1 text-xs"><Published value={item.updates[0].publishedAt} /></p>
            </div>
            <ArrowRight className="shrink-0 text-accent" size={16} />
          </Link>)}
        </nav>}
        <section className="bg-surface p-5">
          <h2 className="mb-2 text-base font-bold">How we select reports</h2>
          <p className="text-sm leading-relaxed">{TOPIC_METHODOLOGY}</p>
        </section>
        <Link to="/news" className={action}>See all local news <ArrowRight size={16} /></Link>
      </aside>
    </div>
  </>;
}

export default function Topics() {
  const { slug } = useParams();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['topics'], queryFn: loadTopics, staleTime: 120_000, refetchInterval: 300_000, retry: 1,
  });
  const topics = data?.filter(item => item.updates.length > 0) ?? [];
  const topic = topics.find(item => item.slug === slug);
  return (
    <Layout>
      <div className="container-news py-7 sm:py-10" lang="en">
        {isLoading ? <div className="min-h-72 py-10" role="status">Loading story trackers…</div>
          : !data ? <>
            <SEO title="Story trackers unavailable" noindex url="/topics" />
            <h1 className={heading}>Story trackers are temporarily unavailable</h1>
            <button type="button" className={action} onClick={() => void refetch()}>Try again</button>
          </> : !slug ? <TopicIndex topics={topics} />
            : topic ? <Timeline key={topic.slug} topic={topic} other={topics.filter(item => item !== topic)} />
              : <>
                <SEO title="Story tracker not found" noindex url={'/topics/' + encodeURIComponent(slug)} />
                <h1 className={heading}>Story tracker not found</h1>
                <Link to="/topics" className={action}>Browse all story trackers <ArrowRight size={16} /></Link>
              </>}
      </div>
    </Layout>
  );
}
