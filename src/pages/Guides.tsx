import { useState } from 'react';
import { Link, useParams } from '@/lib/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Coffee, Dumbbell, MapPin, Sparkles, Star, Utensils } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { StoryImage } from '@/components/StoryImage';
import { GUIDE_INDEX, GUIDE_SLUGS, guideSchema, loadGuides, type GuideEntry, type LocalGuide } from '@/lib/localGuides';
import { eventDate } from '@/lib/eventTime';

const icons = [CalendarDays, Sparkles, Utensils, Coffee, Dumbbell];
const button = 'inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-accent hover:underline underline-offset-4';
const heading = 'font-editorial text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl';

function GuideCover({ guide }: { guide: LocalGuide }) {
  const Icon = icons[GUIDE_SLUGS.indexOf(guide.slug)] ?? MapPin;
  return (
    <Link to={'/guides/' + guide.slug} className="group block border-t-2 border-primary pb-3 pt-5">
      {guide.image && <StoryImage src={guide.image} alt="" className="mb-5 aspect-[2/1] w-full rounded-sm object-cover" />}
      <div className="flex items-center gap-2 text-sm font-bold text-accent">
        <Icon size={17} aria-hidden />{guide.category}
        <ArrowRight className="ml-auto transition-transform group-hover:translate-x-1" size={18} aria-hidden />
      </div>
      <h2 className="mt-3 font-editorial text-2xl font-bold leading-tight tracking-tight group-hover:underline sm:text-3xl">{guide.title}</h2>
      <p className="mt-2">{guide.summary}</p>
    </Link>
  );
}

function GuideIndex({ guides }: { guides: LocalGuide[] }) {
  const current = guides.filter(g => !g.noindex);
  const events = current.filter(g => g.kind === 'event');
  const places = current.filter(g => g.kind === 'place');
  return (
    <>
      <SEO {...GUIDE_INDEX} url="/guides" noindex={!current.length} structuredData={guideSchema(undefined, current)} />
      <header className="mb-9">
        <h1 className={heading}>{GUIDE_INDEX.title}</h1>
        <p className="mt-4 max-w-2xl text-lg">{GUIDE_INDEX.description}</p>
      </header>
      {!!events.length && <div className="mb-10 grid gap-7 md:grid-cols-2">
        {events.map(guide => <GuideCover key={guide.slug} guide={guide} />)}
      </div>}
      <div className="grid gap-7 md:grid-cols-3">
        {places.map(guide => <GuideCover key={guide.slug} guide={guide} />)}
      </div>
      {!current.length && <p>We don’t have enough current listings for a guide yet.</p>}
      <div className="mt-8 flex flex-wrap gap-x-8 border-t pt-4">
        <Link className={button} to="/events">Full event calendar <ArrowRight size={16} /></Link>
        <Link className={button} to="/businesses">Business directory <ArrowRight size={16} /></Link>
      </div>
    </>
  );
}

function Entry({ entry, first }: { entry: GuideEntry; first: boolean }) {
  return (
    <li className="flex gap-5 border-b py-5 md:py-6">
      <div className="min-w-0 grow">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-accent">
          {entry.date && <span>{entry.date}</span>}
          {entry.rating != null && <span className="inline-flex items-center gap-1">
            <Star aria-hidden size={14} fill="currentColor" /> {entry.rating.toFixed(1)}
            <span className="ml-1 font-normal text-muted-foreground">({entry.reviews?.toLocaleString('en-US')} reviews)</span>
          </span>}
          {entry.price && <span>{entry.price}</span>}
        </div>
        <h3 className="font-editorial text-2xl font-bold leading-tight tracking-tight">
          <Link to={entry.href} className="hover:underline">{entry.title}</Link>
        </h3>
        <p className="mt-1.5 text-sm">{entry.address}</p>
        {entry.detail && <p className="mt-3 text-foreground">{entry.detail}</p>}
        <div className="mt-2 flex flex-wrap gap-x-5">
          {entry.external && <a className={button} href={entry.external} target="_blank" rel="noopener noreferrer">
            {entry.date ? 'Event website' : 'Website'} <ArrowUpRight size={16} />
          </a>}
          {entry.directions && <a className={button} href={entry.directions} target="_blank" rel="noopener noreferrer"><MapPin size={15} /> Directions</a>}
          <Link className={button} to={entry.href}>Details <ArrowRight size={15} /></Link>
        </div>
      </div>
      {entry.image && <Link to={entry.href} tabIndex={-1} aria-hidden="true" className="hidden w-[30%] shrink-0 self-start sm:block">
        <StoryImage priority={first} src={entry.image} alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
      </Link>}
    </li>
  );
}

function GuideDetail({ guide, other }: { guide: LocalGuide; other: LocalGuide[] }) {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('');
  const places = guide.kind === 'place';
  const groups = [...new Set(guide.entries.map(e => e.group))];
  const active = groups.includes(filter) ? filter : '';
  const matching = guide.entries.filter(e => !active || e.group === active);
  if (sort === 'rating') matching.sort((a,b) => b.rating! - a.rating! || b.reviews! - a.reviews!);
  if (sort === 'reviews') matching.sort((a,b) => b.reviews! - a.reviews!);
  const sections = sort ? [sort === 'rating' ? 'Highest rating' : 'Most reviews'] : groups.filter(g => !active || g === active);

  return (
    <>
      <SEO title={guide.title} description={guide.description} image={guide.image ?? undefined} noindex={guide.noindex}
        url={'/guides/' + guide.slug} structuredData={guideSchema(guide)} />
      <Link to="/guides" className={button}><ArrowLeft size={16} /> All local guides</Link>
      <header className="mb-8 mt-4 max-w-4xl">
        <h1 className={heading}>{guide.title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-foreground sm:text-xl">{guide.summary}</p>
        {guide.updatedAt && <p className="mt-3 text-sm">Latest listing update · {eventDate(guide.updatedAt, false, true)}</p>}
      </header>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2.2fr)_minmax(290px,1fr)]">
        <section aria-label={places ? 'Places' : 'Events'}>
          {groups.length > 1 && (
            <div className="mb-6 flex flex-wrap gap-3">
              <select className="h-11 max-w-full rounded-sm border bg-white px-3 text-sm font-medium"
                value={active} onChange={event => setFilter(event.target.value)} aria-label={places ? 'Filter by ZIP code' : 'Filter by day'}>
                <option value="">{places ? 'All areas' : 'All dates'}</option>
                {groups.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              {places && <select className="h-11 max-w-full rounded-sm border bg-white px-3 text-sm font-medium"
                value={sort} onChange={event => setSort(event.target.value)} aria-label="Sort places">
                <option value="">By ZIP code</option><option value="rating">Highest rating</option><option value="reviews">Most reviews</option>
              </select>}
            </div>
          )}
          {sections.map(section => (
            <div className="mb-7" key={section}>
              <h2 className="border-t-2 border-primary pt-3 text-lg font-bold tracking-tight">{section}</h2>
              <ul>{matching.filter(entry => sort || entry.group === section)
                .map(entry => <Entry key={entry.href} first={matching[0] === entry} entry={entry} />)}</ul>
            </div>
          ))}
          <Link to={guide.more} className={button}>{places ? 'Explore the full directory' : 'Explore the calendar'} <ArrowRight size={16} /></Link>
        </section>
        <aside>
          {!!guide.questions.length && (
            <section className="mb-8 border-t-2 border-primary pt-4">
              <h2 className="mb-1 font-editorial text-3xl font-bold tracking-tight">Before you go</h2>
              {guide.questions.map(({ question, answer }) => (
                <div key={question} className="border-b py-4">
                  <h3 className="mb-1 text-base font-bold">{question}</h3>
                  <p className="text-sm leading-relaxed">{answer}</p>
                </div>
              ))}
            </section>
          )}
          <section className="mb-7 bg-surface p-5">
            <h2 className="mb-2 text-base font-bold">How we choose listings</h2>
            <p className="text-sm leading-relaxed">{guide.methodology}</p>
          </section>
          {other.length > 0 && <nav aria-label="More guides">
            <h2 className="mb-3 font-editorial text-2xl font-bold">More local guides</h2>
            {other.map(g => <Link key={g.slug} to={'/guides/' + g.slug}
              className="flex items-center justify-between gap-3 border-t py-3 text-sm font-semibold hover:text-accent">
              {g.title} <ArrowRight className="shrink-0" size={16} />
            </Link>)}
          </nav>}
        </aside>
      </div>
    </>
  );
}

export default function Guides() {
  const { slug } = useParams();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['local-guides'], queryFn: loadGuides, staleTime: 120_000, refetchInterval: 300_000, retry: 1,
  });
  const guide = data?.find(g => g.slug === slug);
  return (
    <Layout>
      <div className="container-news py-7 sm:py-10" lang="en">
        {isLoading ? <div role="status" className="min-h-72 py-10">Loading guides…</div>
          : !data ? <>
            <SEO title="Local guides unavailable" noindex url="/guides" />
            <h1 className={heading}>Guides are temporarily unavailable</h1>
            <button type="button" className={button} onClick={() => void refetch()}>Try again</button>
          </> : !slug ? <GuideIndex guides={data} />
            : guide ? <GuideDetail key={guide.slug} guide={guide} other={data.filter(g => g !== guide && !g.noindex)} />
              : <>
                <SEO title="Guide not found" noindex url="/guides" />
                <h1 className={heading}>Guide not found</h1>
                <Link className={button} to="/guides">Browse all Jacksonville guides <ArrowRight size={16} /></Link>
              </>}
      </div>
    </Layout>
  );
}
