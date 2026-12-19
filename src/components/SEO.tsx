export interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'event' | 'place';
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    section?: string;
  };
  structuredData?: object;
  noindex?: boolean;
}

const DEFAULT_TITLE = '904News - Jacksonville News, Events & Community';
const DEFAULT_DESCRIPTION = 'Your source for Jacksonville local news, events, business directory, and community. Stay connected with the 904.';
const DEFAULT_IMAGE = 'https://904news.com/og-default.png';
const SITE_NAME = '904News';
const SITE_URL = 'https://904news.com';

export const SEO = ({
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  url,
  type = 'website',
  article,
  structuredData,
  noindex = false,
}: SEOProps) => {
  const pageTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const pageDescription = description.length > 160 ? description.substring(0, 157).replace(/\s+\S*$/, '') + '…' : description;
  const pageUrl = url ? `${SITE_URL}${url}` : SITE_URL;
  const pageImage = image.startsWith('http') ? image : `${SITE_URL}${image}`;

  return (
    <>
      {/* Primary Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {noindex && <meta name="robots" content="noindex, follow" />}
      {(!noindex || url) && <link rel="canonical" href={pageUrl} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type === 'article' ? 'article' : 'website'} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={pageUrl} />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={pageImage} />


      {/* Article-specific */}
      {article?.publishedTime && (
        <meta property="article:published_time" content={article.publishedTime} />
      )}
      {article?.modifiedTime && (
        <meta property="article:modified_time" content={article.modifiedTime} />
      )}
      {article?.author && <meta property="article:author" content={article.author} />}
      {article?.section && <meta property="article:section" content={article.section} />}

      {/* Structured Data / JSON-LD */}
      {structuredData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      )}
    </>
  );
};

// Helper functions to generate structured data

export const generateArticleSchema = (article: {
  title: string;
  description?: string;
  image?: string;
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
  source?: string;
  url: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': article.source ? 'Article' : 'NewsArticle',
  isBasedOn: article.source,
  headline: article.title,
  description: article.description || '',
  image: article.image || DEFAULT_IMAGE,
  datePublished: article.publishedAt,
  dateModified: article.updatedAt || article.publishedAt,
  author: {
    '@type': 'Organization',
    name: article.author || SITE_NAME,
  },
  publisher: {
    '@type': 'Organization',
    name: SITE_NAME,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/mark.svg`,
    },
  },
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': `${SITE_URL}${article.url}`,
  },
});

export const generateLocalBusinessSchema = (business: {
  name: string;
  description?: string;
  image?: string;
  category?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  url: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: business.name,
  description: business.description || '',
  image: business.image || DEFAULT_IMAGE,
  '@id': `${SITE_URL}${business.url}`,
  url: business.website || `${SITE_URL}${business.url}`,
  telephone: business.phone,
  priceRange: business.priceLevel ? '$'.repeat(business.priceLevel) : undefined,
  address: business.address ? {
    '@type': 'PostalAddress',
    streetAddress: business.address,
    addressLocality: business.city || 'Jacksonville',
    addressRegion: business.state || 'FL',
    postalCode: business.zipCode,
    addressCountry: 'US',
  } : undefined,
  aggregateRating: business.rating ? {
    '@type': 'AggregateRating',
    ratingValue: business.rating,
    reviewCount: business.reviewCount || 0,
    bestRating: 5,
    worstRating: 1,
  } : undefined,
});

export const generateBreadcrumbSchema = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: `${SITE_URL}${item.url}`,
  })),
});

export const generateWebsiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  publisher: {
    '@type': 'NewsMediaOrganization',
    '@id': SITE_URL + '/#publisher',
    name: SITE_NAME, url: SITE_URL,
    logo: SITE_URL + '/mark.svg',
    areaServed: { '@type': 'City', name: 'Jacksonville, Florida' },
    publishingPrinciples: SITE_URL + '/about',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
});
