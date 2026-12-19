import { Link } from '@/lib/navigation';
import { StoryImage } from '@/components/StoryImage';
import { SaveStory } from '@/components/article/SaveStory';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import type { StoryPreview } from '@/hooks/useSavedStories';
import { cleanStoryText, storyCategory, storyDate } from '@/lib/storyPresentation';
import { cn } from '@/lib/utils';

type ArticleVariant = 'featured' | 'standard' | 'horizontal' | 'compact';

interface ArticleCardProps {
  article: StoryPreview;
  variant?: ArticleVariant;
  showImage?: boolean;
  showExcerpt?: boolean;
  className?: string;
  deviceOnly?: boolean;
}

const layouts = {
  featured: 'grid gap-5 lg:grid-cols-[55%_1fr] lg:items-center lg:gap-8',
  standard: 'flex flex-col gap-3.5',
  horizontal: 'flex items-start gap-3 sm:gap-6',
  compact: 'flex items-start gap-3',
};
const photos = {
  featured: 'aspect-[16/10]',
  standard: 'aspect-[16/10]',
  horizontal: 'order-last aspect-square w-[28%] sm:order-first sm:aspect-[4/3] sm:w-[32%] sm:max-w-60',
  compact: 'order-last size-16',
};
const headlines = {
  featured: 'text-3xl md:text-[2.65rem] leading-[1.08]',
  standard: 'text-[1.36rem] leading-[1.16]',
  horizontal: 'text-[1.24rem] leading-[1.14] sm:text-[1.65rem]',
  compact: 'text-[1.14rem] leading-[1.2]',
};

export function ArticleCard({
  article, variant = 'standard', showImage = true, showExcerpt = true, className, deviceOnly,
}: ArticleCardProps) {
  const { language } = useLanguage();
  const compact = variant === 'compact';
  const title = cleanStoryText(article.title);
  const excerpt = cleanStoryText(article.excerpt);
  const date = article.published_at || article.created_at;
  const when = storyDate(date, language);
  return (
    <article className={cn('relative isolate min-w-0', layouts[variant], className)}>
      {showImage && (
        <div className={cn('shrink-0 overflow-hidden rounded-sm bg-muted', photos[variant])}>
          <StoryImage src={article.image_url} alt="" className="size-full object-cover" />
        </div>
      )}
      <div className="min-w-0 flex-1 break-words">
        {!compact && (
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
            {storyCategory(article.category, language)}
          </div>
        )}
        <h3 className={cn('font-editorial font-bold tracking-[-0.018em] text-primary', headlines[variant])}>
          <Link
            to={'/news/' + encodeURIComponent(article.slug || article.id)}
            className="after:absolute after:inset-0 hover:text-accent focus-visible:outline-accent"
          >
            {title}
          </Link>
        </h3>
        {!compact && showExcerpt && excerpt && excerpt !== title && (
          <p className={cn('mt-2 text-[15px] leading-6 text-muted-foreground',
            variant === 'horizontal' ? 'hidden sm:line-clamp-2'
              : variant === 'featured' ? 'line-clamp-3 text-lg' : 'line-clamp-2')}>
            {excerpt}
          </p>
        )}
        <div className={cn('flex items-center justify-between gap-1 text-[12px] text-muted-foreground', compact ? 'mt-2' : 'mt-1')}>
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-medium">{article.source_name}</span>
            {when && (
              <time dateTime={date ?? undefined} className="whitespace-nowrap">
                {article.source_name && <span aria-hidden className="mr-1.5">·</span>}{when}
              </time>
            )}
          </div>
          {!compact && <SaveStory article={article} deviceOnly={deviceOnly} className="-mr-2" />}
        </div>
      </div>
    </article>
  );
}

export function ArticleCardSkeleton({ variant = 'standard' }: { variant?: ArticleVariant }) {
  return (
    <div className={layouts[variant]} aria-hidden>
      <Skeleton className={cn('shrink-0 rounded-sm', photos[variant])} />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}
