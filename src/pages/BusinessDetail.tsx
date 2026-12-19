import { lazy, Suspense, useMemo } from 'react';
import { Link, useLocation, useParams } from '@/lib/navigation';
import { ArrowLeft, ArrowUpRight, BadgeCheck, Globe, MapPin, Navigation, Phone, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Layout } from '@/components/layout/Layout';
import { SEO, generateLocalBusinessSchema } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { StoryImage } from '@/components/StoryImage';
import { BusinessCard, BusinessRating, SaveBusiness } from '@/components/directory/BusinessCard';
import { useBusiness, useBusinessPhone } from '@/hooks/useBusinesses';
import { useBusinessDirectory } from '@/hooks/useBusinessDirectory';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { businessAddress, businessHours, categoryName, hasLocation, mapsUrl } from '@/lib/publicBusiness';
import { nearbyBusinesses } from '@/lib/directoryFilter';

const BusinessMap = lazy(() => import('@/components/directory/BusinessMap'));
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const timeZone = 'America/New_York';

export default function BusinessDetail() {
  const { slug } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const es = useLanguage().language === 'es';
  const { data: business, isLoading, error, refetch } = useBusiness(slug || '');
  const { data: phone } = useBusinessPhone(business?.id, user?.id);
  const { data: directory } = useBusinessDirectory(!!business);
  const locations = useMemo(() => business ? [business] : [], [business]);
  const directoryUrl = typeof state?.directory === 'string' && state.directory.startsWith('/businesses?')
    ? state.directory : '/businesses';

  if (isLoading) {
    return (
      <Layout>
        <div className="container-news py-12 space-y-6">
          <Skeleton className="h-5 w-36" /><Skeleton className="h-14 w-3/4" />
          <div className="grid gap-6 md:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
        </div>
      </Layout>
    );
  }
  if (error || !business) {
    const message = error ? (es ? 'No se pudo cargar el negocio' : 'This listing couldn’t be loaded')
      : (es ? 'Negocio no encontrado' : 'Listing not found');
    return (
      <Layout>
        <SEO title={message} noindex />
        <div className="container-news py-20 text-center">
          <h1 className="font-editorial mb-5">{message}</h1>
          <div className="flex flex-wrap gap-3 justify-center">
            {error && <Button variant="outline" onClick={() => refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>}
            <Button asChild><Link to={directoryUrl}>{es ? 'Ver directorio' : 'Browse the directory'}</Link></Button>
          </div>
        </div>
      </Layout>
    );
  }

  const category = categoryName(business.category, es);
  const address = businessAddress(business);
  const schedule = businessHours(business.hours);
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone });
  const related = nearbyBusinesses(business, directory ?? []);
  const description = business.description || business.short_description;
  const photos = [...new Set([business.cover_image_url, ...(business.gallery_urls || [])].filter(Boolean))];
  const route = `/businesses/${encodeURIComponent(business.slug || business.id)}`;
  const locale = es ? 'es-US' : 'en-US';
  const checked = business.last_synced_at && new Date(business.last_synced_at).toLocaleDateString(locale, {
    month: 'short', day: 'numeric', year: 'numeric', timeZone,
  });

  async function share() {
    const url = new URL(route, window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: business!.name, url });
      await navigator.clipboard.writeText(url);
      toast.success(es ? 'Enlace copiado' : 'Link copied');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      window.prompt(es ? 'Copia este enlace' : 'Copy this link', url);
    }
  }

  return (
    <Layout>
      <SEO noindex={!/^\s*\d+/.test(business.address || '') || !business.city || business.latitude == null || business.longitude == null ||
          !(business.website || ((business.rating || 0) > 0 && (business.review_count || 0) > 0))}
        title={`${business.name} · ${business.city || 'Jacksonville'}`}
        description={description || [business.name, category, address].filter(Boolean).join(' · ')}
        image={business.cover_image_url || business.logo_url || undefined}
        url={route} type="place"
        structuredData={generateLocalBusinessSchema({
          name: business.name, description: description || undefined, category,
          image: business.cover_image_url || business.logo_url || undefined, address: business.address || undefined,
          city: business.city || undefined, state: business.state || undefined, zipCode: business.zip_code || undefined,
          website: business.website || undefined, rating: business.rating || undefined, reviewCount: business.review_count || undefined,
          priceLevel: business.price_level || undefined, url: route,
        })}
      />
      <div className="container-news py-7 md:py-10">
        <Link to={directoryUrl} className="inline-flex items-center gap-2 text-sm font-medium hover:text-accent mb-7">
          <ArrowLeft className="size-4" />{es ? 'Directorio de empresas' : 'Business directory'}
        </Link>
        <header className="border-b-2 border-primary pb-7">
          <div className="flex items-center gap-3 mb-3">
            <Link to={`/businesses?category=${encodeURIComponent(business.category)}`} className="text-accent font-semibold text-sm hover:underline">
              {category}
            </Link>
            {business.verified && <span className="inline-flex items-center gap-1 text-sm"><BadgeCheck className="size-4 text-accent" /> {es ? 'Verificado' : 'Verified'}</span>}
          </div>
          <div className="flex items-center gap-4 mb-4">
            {business.logo_url && <img alt="" src={business.logo_url} referrerPolicy="no-referrer" className="size-16 object-contain" onError={e => { e.currentTarget.hidden = true; }} />}
            <h1 className="font-editorial text-4xl font-bold sm:text-5xl lg:text-6xl break-words min-w-0">{business.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <BusinessRating business={business} />
            {checked && <span className="text-sm text-muted-foreground">{es ? 'Datos del' : 'Listing data from'} {checked}</span>}
          </div>
          <div className="flex gap-2 flex-wrap mt-6">
            <Button asChild className="h-11 bg-accent hover:bg-accent/90">
              <a href={mapsUrl(business, true)} target="_blank" rel="noopener noreferrer"><Navigation />{es ? 'Cómo llegar' : 'Get directions'}</a>
            </Button>
            {phone && user && (
              <Button asChild variant="outline" className="h-11">
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone />{phone}</a>
              </Button>
            )}
            {business.website && (
              <Button asChild variant="outline" className="h-11">
                <a href={business.website} target="_blank" rel="noopener noreferrer"><Globe />{es ? 'Sitio web' : 'Visit website'}<ArrowUpRight /></a>
              </Button>
            )}
            <SaveBusiness business={business} showLabel />
            <Button className="h-11" variant="outline" onClick={share}><Share2 />{es ? 'Compartir' : 'Share'}</Button>
          </div>
        </header>
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-14 py-8">
          <section className="space-y-5">
            {description && <p className="text-foreground leading-7 whitespace-pre-line">{description}</p>}
            <div>
              <h2 className="font-editorial text-3xl font-bold mb-3">{es ? 'Planifica tu visita' : 'Plan your visit'}</h2>
              {address && <a href={mapsUrl(business)} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 hover:text-accent hover:underline">
                <MapPin className="size-5 shrink-0 mt-0.5 text-accent" />{address}
              </a>}
            </div>
            {Object.keys(schedule).length > 0 && (
              <section>
                <h3 className="font-semibold mb-2">{es ? 'Horario local' : 'Local hours'}</h3>
                <dl className="text-sm">
                  {days.map((day, index) => {
                    const hours = schedule[day.toLowerCase()];
                    if (!hours) return null;
                    return (
                      <div key={day} className={cnDay(day === today)}>
                        <dt>{es ? dias[index] : day}</dt>
                        <dd className="text-right">{es && /^closed$/i.test(hours) ? 'Cerrado' : hours}</dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            )}
            {!!business.amenities?.length && <p className="text-sm capitalize">{business.amenities.join(' · ').replace(/_/g, ' ')}</p>}
            <a href={mapsUrl(business)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
              {es ? 'Ver horarios y reseñas en Google Maps' : 'Check hours and reviews on Google Maps'} <ArrowUpRight className="size-4 shrink-0" />
            </a>
          </section>
          {hasLocation(business) && <Suspense fallback={<Skeleton className="h-72" />}><BusinessMap listings={locations} /></Suspense>}
          {!!photos.length && (
            <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-3">
              {photos.map((url, index) => (
                <Dialog key={url}>
                  <DialogTrigger className="overflow-hidden rounded-sm">
                    <StoryImage src={url} className="aspect-video object-cover w-full" alt={`${business.name} · ${index + 1}`} />
                  </DialogTrigger>
                  <DialogContent aria-describedby={undefined} className="max-w-4xl">
                    <DialogTitle>{business.name}</DialogTitle>
                    <StoryImage src={url} className="w-full max-h-[75vh] object-contain" alt={business.name} />
                  </DialogContent>
                </Dialog>
              ))}
            </div>
          )}
        </div>
        {!!related.length && (
          <section className="border-t-2 border-primary pt-5">
            <h2 className="font-editorial text-3xl font-bold mb-4">{es ? 'Otros negocios de la categoría' : 'More in this category'}</h2>
            <div className="grid md:grid-cols-3 gap-x-8">
              {related.map(other => <BusinessCard key={other.id} business={other} />)}
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}

function cnDay(today: boolean) {
  return 'border-t flex justify-between gap-6 py-2 ' + (today ? 'font-semibold text-accent' : '');
}
