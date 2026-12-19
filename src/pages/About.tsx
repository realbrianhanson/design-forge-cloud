import { Link, useLocation } from '@/lib/navigation';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useLanguage } from '@/hooks/useLanguage';

export default function About() {
  const { pathname } = useLocation();
  const es = useLanguage().language === 'es';
  const title = pathname === '/privacy' ? 'How we use information' : pathname === '/terms' ? 'Using 904News' : es ? 'Sobre 904News' : 'About 904News';
  const about = pathname === '/about';
  return <Layout>
    <SEO url={pathname} title={title} noindex={!about}
      description="How 904News covers Jacksonville, credits original reporting and assembles local guides."/>
    <article className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="font-editorial text-5xl font-bold">{title}</h1>
      <div className="mt-8 space-y-5 border-t-2 border-primary pt-6 [&_h2]:font-editorial [&_h2]:text-2xl [&_a]:text-accent [&_a]:underline">
        {about ? <>
          <h2>{es ? 'Noticias de la costa noreste de Florida' : 'Reporting from across the First Coast'}</h2>
          <p>{es ? '904News reúne noticias de Jacksonville Today, The Tributary, The Jaxson y Jacksonville Free Press. Cada artículo enlaza a la fuente original cuando está disponible.' : '904News brings together Jacksonville reporting from outlets including Jacksonville Today, The Tributary, The Jaxson and Jacksonville Free Press. We name the publisher and link to the original story when available.'}</p>
          <h2>{es ? 'Cómo se elaboran los resúmenes' : 'How stories become briefings'}</h2>
          <p>{es ? 'El sitio usa IA para resumir noticias y elaborar preguntas y respuestas. Es posible que haya errores. Consulta la fuente para ver el informe completo y las correcciones.' : 'We use AI to summarize published reporting and identify local implications and reader questions. A summary can miss context or contain errors. Follow the source link for the original account and any corrections.'}</p>
          <h2>{es ? 'Datos de la comunidad' : 'Planning a day in Jacksonville'}</h2>
          <p>{es ? 'Los eventos provienen de calendarios locales y envíos aprobados. Confirma horarios y entradas directamente con el organizador.' : 'Our calendar combines local organizer listings and approved submissions. Confirm prices, start times and availability with the organizer. Business hours and ratings reflect the latest information in our directory and may change.'}</p>
          <div className="flex flex-wrap gap-5"><Link to="/events/submit">{es ? 'Enviar un evento' : 'Submit an event'}</Link><Link to="/businesses/add">{es ? 'Agregar un negocio' : 'List a business'}</Link></div>
        </> : pathname === '/privacy' ? <>
          <h2>Information you provide</h2>
          <p>904News uses Supabase for accounts, sign-in sessions, newsletter requests, saved items and community submissions. Signing up for a newsletter stores your email address and selections. Comments and approved listing details can appear publicly.</p>
          <h2>On your device</h2>
          <p>This site stores sign-in sessions, language and reading preferences in your browser. Guest bookmarks stay on this device. Clearing site data removes these bookmarks and signs you out. You can remove account bookmarks from your <Link to="/saved">saved list</Link>.</p>
          <h2>Other sites</h2>
          <p>Maps, publisher images and weather graphics may load from other providers. Your browser sends those providers a request, including your IP address. Links to publishers, event organizers and businesses open sites with their own practices.</p>
        </> : <>
          <h2>Community contributions</h2>
          <p>Submit accurate information that you have permission to share. Keep comments related to the story. Leave out harassment, impersonation, private personal information and spam. Event and business submissions are subject to review.</p>
          <h2>Sources and changes</h2>
          <p>Publisher links lead to the original reporting. Use the full article to check context and corrections. Check an organizer’s calendar or a business’s website before traveling or buying a ticket. For urgent weather and public safety updates, use the official sources linked on those pages.</p>
          <Link to="/privacy">How we use information</Link>
        </>}
      </div>
    </article>
  </Layout>;
}
