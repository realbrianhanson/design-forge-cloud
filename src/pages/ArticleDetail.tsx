import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from '@/lib/navigation';
import { ArrowLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO, generateArticleSchema } from '@/components/SEO';
import { ArticleCard } from '@/components/home/ArticleCard';
import { EngagementBar } from '@/components/article/EngagementBar';
import { AiSummaryCard } from '@/components/article/AiSummaryCard';
import { TldrBullets, LocalImpact, ArticleFaq, type FaqItem } from '@/components/article/ArticleEnrichment';
import { CommentsSection } from '@/components/article/CommentsSection';
import { RelatedIncidentCard } from '@/components/crime/RelatedIncidentCard';
import { StoryImage, usablePhoto } from '@/components/StoryImage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useArticle, useRelatedArticles } from '@/hooks/useArticles';
import { useArticleComments } from '@/hooks/useComments';
import { useLanguage } from '@/hooks/useLanguage';
import { cleanStoryText, storyCategory } from '@/lib/storyPresentation';

const buildFaqJsonLd = (items: FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(q => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: { '@type': 'Answer', text: q.answer },
  })),
});

function validFaq(item: unknown): item is FaqItem {
  return !!item && typeof item === 'object' &&
    'question' in item && typeof item.question === 'string' &&
    'answer' in item && typeof item.answer === 'string';
}

function publicUrl(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    return undefined;
  }
}

const sizeKey = '904news-reading-size';

export default function ArticleDetail() {
  const { slug } = useParams();
  const { hash } = useLocation();
  const { t, language } = useLanguage();
  const es = language === 'es';
  const { data: article, isLoading, error, refetch } = useArticle(slug || '');
  const { data: related } = useRelatedArticles(article?.category ?? '', article?.id ?? '', 3, article?.language ?? undefined);
  const comments = useArticleComments(article?.id ?? '');
  const [large, setLarge] = useState(false);

  useEffect(() => {
    try { setLarge(localStorage.getItem(sizeKey) === 'large'); } catch { /* The browser may block storage. */ }
  }, []);

  function toggleSize() {
    setLarge(!large);
    try { localStorage.setItem(sizeKey, large ? 'standard' : 'large'); } catch { /* Keep the in-page preference. */ }
  }

  useEffect(() => {
    if (article?.id && hash === '#comments') document.getElementById('comments')?.scrollIntoView();
  }, [article?.id, hash]);

  if (isLoading) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl space-y-5 px-4 py-10" aria-busy>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-5 w-52" />
          <Skeleton className="aspect-[16/9]" />
        </div>
      </Layout>
    );
  }

  if (error || !article) {
    const message = error ? (es ? 'No pudimos cargar el artículo.' : 'We couldn’t load this story.')
      : (es ? 'Este artículo no está disponible.' : 'This story is unavailable.');
    return (
      <Layout>
        <SEO title={message} noindex />
        <div className="container-news py-20 text-center">
          <h1 className="mb-6 font-editorial text-4xl font-bold">{message}</h1>
          <div className="flex flex-wrap justify-center gap-4">
            <Button asChild><Link to="/news"><ArrowLeft /> {t.news.latestNews}</Link></Button>
            {error && <Button variant="outline" onClick={() => refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>}
          </div>
        </div>
      </Layout>
    );
  }

  const title = cleanStoryText(article.title);
  const category = storyCategory(article.category, language);
  const categoryPath = '/news?category=' + encodeURIComponent(article.category);
  const url = '/news/' + encodeURIComponent(article.slug || article.id);
  const aggregated = article.content_type === 'aggregated';
  const author = cleanStoryText(article.source_name);
  const source = publicUrl(article.source_url);
  const excerpt = cleanStoryText(article.excerpt);
  const summary = cleanStoryText(article.ai_summary);
  const description = excerpt || summary || title;
  const paragraphs = !aggregated && article.content ? article.content.split(/\n\s*\n/).map(cleanStoryText).filter(Boolean) : [];
  const photo = article.image_url && usablePhoto(article.image_url) ? article.image_url : undefined;
  const published = article.published_at || article.created_at || undefined;
  const modified = article.updated_at ?? undefined;
  const date = published && new Date(published);
  const displayDate = date && Number.isFinite(date.getTime()) ? date.toLocaleString(es ? 'es-US' : 'en-US', {
    timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric',
    ...(article.published_at ? { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' } : {}),
  }) : '';
  const points = (article.tldr_bullets || []).map(cleanStoryText).filter(Boolean);
  const impact = (article.local_impact || []).map(cleanStoryText).filter(Boolean);
  const faq = Array.isArray(article.faq) ? article.faq.flatMap(item => validFaq(item) ? [{
    question: cleanStoryText(item.question), answer: cleanStoryText(item.answer),
  }] : []).filter(item => item.question && item.answer) : [];
  const schema = generateArticleSchema({
    title, description, image: photo, publishedAt: published, updatedAt: aggregated ? published : modified, author, url,
    source: aggregated ? source : undefined,
  });
  const hasEnrichment = !!(points.length || impact.length || faq.length);

  return (
    <Layout>
      <SEO title={title} description={description} image={photo} url={url}
        noindex={aggregated && (!summary || !source || !points.length || !impact.length || article.enrichment_status !== 'complete')}
        type="article" article={{ publishedTime: published, modifiedTime: aggregated ? published : modified, author, section: category }}
        structuredData={faq.length ? [schema, buildFaqJsonLd(faq)] : schema}
      />
      <article className="mx-auto max-w-[980px] px-4 py-7 sm:px-8 sm:py-10">
        <header className="mx-auto max-w-[820px]">
          <nav className="mb-4 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-accent">
            <Link to="/news" className="hover:underline">{t.nav.news}</Link>
            <ChevronRight size={14} aria-hidden />
            <Link to={categoryPath} className="hover:underline">{category}</Link>
          </nav>
          <h1 className="text-balance font-editorial text-[2.2rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[3rem] md:text-[3.45rem]">
            {title}
          </h1>
          {excerpt && excerpt !== title && excerpt !== summary && paragraphs[0] !== excerpt && (
            <p className={large ? 'mt-5 text-2xl leading-relaxed' : 'mt-4 text-lg leading-relaxed sm:text-xl'}>{excerpt}</p>
          )}
          <div className="mb-4 mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            {author && (source
              ? <a href={source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold hover:text-accent">
                  {author} <ArrowUpRight size={15} />
                </a>
              : <span className="font-semibold">{author}</span>
            )}
            {displayDate && <time className="text-muted-foreground" dateTime={published}>{displayDate}</time>}
          </div>
          <EngagementBar articleId={article.id} large={large} toggleSize={toggleSize} />
        </header>
        {photo && (
          <figure className="mt-6 aspect-[16/9] overflow-hidden rounded-sm bg-muted">
            <StoryImage src={photo} alt={title} priority className="size-full object-cover" />
          </figure>
        )}

        <div className="mx-auto max-w-[710px]">
          <div className={large ? 'text-[22px]' : 'text-[17px] sm:text-[18px]'}>
            {paragraphs.map((paragraph, index) => (
              <p key={index} className="mt-5 text-[1.08em] leading-[1.75] text-foreground">{paragraph}</p>
            ))}
            {aggregated && summary && <AiSummaryCard summary={summary} />}
            {hasEnrichment && (
              <p className="mt-6 text-sm">{es
                ? 'La información adicional se generó con IA. Consulta la fuente original para confirmar los detalles.'
                : 'AI generated the additional context below. Check the original reporting for details.'}</p>
            )}
            <TldrBullets bullets={points} />
            <LocalImpact bullets={impact} />
            <ArticleFaq items={faq} />
          </div>
          {source && aggregated && (
            <a href={source} target="_blank" rel="noopener noreferrer"
              className="mt-7 flex items-center justify-between gap-4 rounded-sm bg-primary px-5 py-4 font-medium text-white transition-colors hover:bg-accent">
              {es ? 'Leer el artículo completo' : 'Read the full story'}{author && ' · ' + author}
              <ArrowUpRight className="size-5 shrink-0" />
            </a>
          )}
          {article.category === 'crime' && article.related_incident_id && (
            <RelatedIncidentCard incidentId={article.related_incident_id} className="mt-6" />
          )}
          <CommentsSection key={article.id} articleId={article.id} comments={comments.data || []} isLoading={comments.isLoading}
            error={comments.isError} retry={comments.refetch} />
        </div>

        {!!related?.length && (
          <section className="mt-12 border-t-2 border-primary pt-5">
            <h2 className="mb-6 font-editorial text-3xl font-bold">{t.article.relatedArticles}</h2>
            <div className="grid gap-6 sm:grid-cols-3">
              {related.map(story => <ArticleCard key={story.id} article={story} showExcerpt={false} />)}
            </div>
          </section>
        )}
      </article>
    </Layout>
  );
}
