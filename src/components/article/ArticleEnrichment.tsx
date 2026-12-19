import { useLanguage } from '@/hooks/useLanguage';

export interface FaqItem {
  question: string;
  answer: string;
}

function Points({ title, bullets }: { title: string; bullets: string[] }) {
  if (!bullets.length) return null;
  return (
    <section className="mt-7">
      <h2 className="font-editorial text-[1.35em] font-bold leading-tight">{title}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-accent">
        {bullets.map((point, index) => <li key={index}>{point}</li>)}
      </ul>
    </section>
  );
}

export function TldrBullets({ bullets }: { bullets: string[] }) {
  const es = useLanguage().language === 'es';
  return <Points title={es ? 'Puntos clave' : 'Key points'} bullets={bullets} />;
}

export function LocalImpact({ bullets }: { bullets: string[] }) {
  const es = useLanguage().language === 'es';
  return <Points title={es ? 'Qué significa para Jacksonville' : 'What it means for Jacksonville'} bullets={bullets} />;
}

export function ArticleFaq({ items }: { items: FaqItem[] }) {
  const es = useLanguage().language === 'es';
  if (!items.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-editorial text-[1.35em] font-bold leading-tight">
        {es ? 'Preguntas frecuentes' : 'Frequently asked questions'}
      </h2>
      <div className="w-full">
        {items.map((q, i) => (
          <details key={i} className="border-b py-4">
            <summary className="cursor-pointer text-left text-[1em] font-semibold">{q.question}</summary>
            <p className="pt-3 text-[1em] leading-relaxed text-foreground">{q.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
