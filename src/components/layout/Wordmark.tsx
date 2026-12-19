import { cn } from '@/lib/utils';

export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span aria-label="904News" className={cn(
      'inline-block whitespace-nowrap font-editorial text-[42px] font-[900] tracking-[-0.059em]',
      inverted ? 'text-white' : 'text-primary', className, 'leading-none'
    )} style={{fontVariationSettings: '"opsz" 44'}}>
      <span className={cn('mr-[0.035em] tabular-nums tracking-[-0.065em]', inverted ? 'text-teal-300' : 'text-accent')}>904</span>News
    </span>
  );
}
