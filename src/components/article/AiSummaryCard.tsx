import { useLanguage } from '@/hooks/useLanguage';

export function AiSummaryCard({ summary }: { summary: string }) {
  const { language } = useLanguage();
  return (
    <div className="mt-7 border-l-[3px] border-accent pl-5">
      <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-accent">
        {language === 'es' ? 'Resumen generado por IA' : 'AI-generated summary'}
      </h2>
      <p className="mt-2 text-[1em] leading-[1.65] text-foreground">{summary}</p>
    </div>
  );
}
