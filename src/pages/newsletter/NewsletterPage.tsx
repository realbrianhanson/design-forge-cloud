import { Mail } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { NewsletterSignupForm } from '@/components/newsletter/NewsletterSignupForm';
import { useLanguage } from '@/hooks/useLanguage';

export default function NewsletterPage() {
  const es = useLanguage().language === 'es';
  const description = es
    ? 'Apúntate a la lista de lanzamiento de 904News y elige qué noticias de Jacksonville quieres recibir.'
    : 'Join the 904News launch list and choose which Jacksonville stories you’d like to get by email.';
  return (
    <Layout>
      <SEO title={es ? 'Boletines de Jacksonville' : 'Jacksonville newsletters'} description={description} url="/newsletter" />
      <div className="container-news py-8 md:py-16">
        <div className="mx-auto grid max-w-5xl gap-7 md:grid-cols-2 md:items-center md:gap-14">
          <header>
            <div className="mb-4 flex items-center gap-2 text-sm font-bold text-accent">
              <Mail aria-hidden className="h-5 w-5" />
              {es ? 'Próximamente' : 'Coming soon'}
            </div>
            <h1 className="font-editorial text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              {es ? 'Jacksonville en tu correo' : 'Jacksonville in your inbox'}
            </h1>
            <p className="mt-4 max-w-md md:text-lg">{description}</p>
          </header>
          <NewsletterSignupForm variant="full" source="newsletter_page" />
        </div>
      </div>
    </Layout>
  );
}
