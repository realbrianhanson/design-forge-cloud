import { useLanguage } from '@/hooks/useLanguage';

export function RatingFilter({ value, onChange }: { value: string; onChange: (rating: string) => void }) {
  const es = useLanguage().language === 'es';
  return (
    <select className="bg-background rounded border px-2 text-sm h-11 min-w-0" aria-label={es ? 'Puntuación mínima' : 'Minimum rating'}
      value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{es ? 'Puntuación' : 'Any rating'}</option>
      {[3, 4, 4.5, 4.7, 4.8].map(rating => (
        <option key={rating} value={rating}>{rating}+ {es ? 'estrellas' : 'stars'}</option>
      ))}
    </select>
  );
}
