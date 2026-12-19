import { Link } from '@/lib/navigation';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { FrontStory } from '@/hooks/useFrontPage';
import { StoryImage } from '@/components/StoryImage';
import { SaveStory } from '@/components/article/SaveStory';
import { cleanStoryText, storyCategory, storyDate } from '@/lib/storyPresentation';
import { cn } from '@/lib/utils';

function path(story: FrontStory) {
  return '/news/' + encodeURIComponent(story.slug || story.id);
}

export function HeroSection({ lead, latest, picks }: { lead: FrontStory; latest: FrontStory[]; picks: FrontStory[] }) {
  const { language } = useLanguage();
  const es = language === 'es';
  const [index, setIndex] = useState(0);
  const slides = [lead, ...picks];
  const current = index % slides.length;
  const item = slides[current];
  const title = cleanStoryText(item.title);
  const excerpt = cleanStoryText(item.excerpt);
  const change = (direction: number) => setIndex((current + direction + slides.length) % slides.length);

  return (
    <section aria-label={es ? 'Portada' : 'Top stories'} className={cn('grid items-stretch gap-7 lg:gap-8 xl:gap-10', latest.length > 0 && 'lg:grid-cols-[1.95fr_1fr]')}>
      <article className="group relative isolate flex min-h-[370px] flex-col justify-end overflow-hidden rounded-[10px] bg-primary sm:min-h-[455px] lg:min-h-[495px] xl:min-h-[520px]">
        <StoryImage key={item.id} src={item.image_url} alt="" priority
          className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-700 group-hover:scale-[1.025]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(3,16,24,0.02)_10%,rgba(3,16,24,0.14)_35%,rgba(3,16,24,0.8)_78%,rgba(2,15,24,0.97)_100%)]" />
        <SaveStory article={item} className="absolute right-4 top-4 z-10 bg-black/45 text-white backdrop-blur-sm hover:bg-white aria-pressed:bg-white aria-pressed:text-accent sm:right-5 sm:top-5"/>
        <div className="px-5 pb-4 pt-[100px] md:px-8 md:pb-7 xl:px-10 xl:pb-8">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.14em] text-white sm:text-xs">
            <span className="h-[3px] w-7 bg-teal-300" />{storyCategory(item.category, language)}
          </div>
          <div aria-live="polite" aria-atomic>
            <h1 className={cn('mt-2.5 max-w-[19em] text-balance font-editorial font-bold !leading-[1.075] tracking-[-.032em] text-white',
              title.length > 85 ? 'text-[26px] sm:text-[36px] xl:text-[41px]' : 'text-[30px] sm:text-[42px] xl:text-[50px]')}>
              <Link to={path(item)} className="after:absolute after:inset-0 focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-teal-200">{title}</Link>
            </h1>
            {excerpt && excerpt !== title && (
              <p className="mt-3 hidden max-w-[58ch] text-pretty text-base leading-[1.44] text-white/90 sm:line-clamp-2 xl:text-[17px]">{excerpt}</p>
            )}
          </div>
          <div className="mt-4 flex min-h-9 items-center justify-between gap-3 md:mt-5">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-white/90 sm:text-[13px]">
              <span className="font-semibold">{item.source_name}</span>
              <time dateTime={item.published_at || undefined}>
                {item.source_name && <span aria-hidden className="mr-2 text-white/60">·</span>}
                {storyDate(item.published_at, language)}
              </time>
            </div>
            {slides.length > 1 && (
              <div className="relative flex shrink-0 items-center gap-2 text-white">
                <div className="mr-2 hidden items-center sm:flex">
                  {slides.map((slide, i) => <button key={slide.id} onClick={() => setIndex(i)}
                    type="button" className="grid h-9 place-items-center px-[3px]" aria-label={slide.title} aria-pressed={current === i}>
                    <span className={cn('h-1.5 rounded-full transition-all', current === i ? 'w-5 bg-white' : 'w-1.5 bg-white/50')} />
                  </button>)}
                </div>
                {[-1, 1].map(dir => (
                  <button key={dir} type="button" onClick={() => change(dir)}
                    aria-label={dir === 1 ? (es ? 'Siguiente noticia' : 'Next story') : (es ? 'Noticia anterior' : 'Previous story')}
                    className="grid size-9 place-items-center rounded-full border border-white/60 hover:bg-white hover:text-primary">
                    {dir === 1 ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>

      {latest.length > 0 && (
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between border-b border-primary pb-3">
            <h2 className="flex items-center gap-3 font-editorial text-[28px] font-bold leading-[1.1] tracking-tight">
              <span className="ml-1 size-2.5 rounded-full bg-accent ring-4 ring-accent/10" />{es ? 'Lo último' : 'The latest'}
            </h2>
            <Link to="/news" className="inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline">{es ? 'Ver todo' : 'All news'} <ArrowRight size={16}/></Link>
          </div>
          <div className="flex flex-1 flex-col divide-y">
            {latest.map((story) => (
              <Link key={story.id} to={path(story)} className="group flex flex-1 items-center gap-4 py-4 last:pb-0 xl:gap-5">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-xs font-medium text-muted-foreground">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-[.105em] text-accent">{storyCategory(story.category, language)}</span>
                    <span aria-hidden>·</span>
                    <time dateTime={story.published_at || undefined}>{storyDate(story.published_at, language)}</time>
                  </div>
                  <h3 className="font-editorial text-[19px] font-bold leading-[1.16] tracking-[-.018em] transition-colors group-hover:text-accent sm:text-[21px] lg:text-[18px] xl:text-[20px]">
                    {cleanStoryText(story.title)}
                  </h3>
                </div>
                <div className="w-[26%] max-w-[118px] shrink-0 overflow-hidden rounded-md bg-muted">
                  <StoryImage src={story.image_url} alt="" loading="eager" className="aspect-[1.32] size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
