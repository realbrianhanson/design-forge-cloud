import { useLanguage } from '@/hooks/useLanguage';
import { AmenitiesFilter } from './AmenitiesFilter';
import { RatingFilter } from './RatingFilter';
import type { Tables } from '@/integrations/supabase/types';
import type { Business } from '@/lib/publicBusiness';

interface EnhancedFilterBarProps {
  neighborhoods: Tables<'neighborhoods'>[];
  listings: Business[];
  params: URLSearchParams;
  update: (key: string, value: string) => void;
}

export function EnhancedFilterBar({ neighborhoods, listings, params, update }: EnhancedFilterBarProps) {
  const es = useLanguage().language === 'es';
  const neighborhood = params.get('neighborhood');
  const area = neighborhoods.find(n => n.id === neighborhood || n.slug === neighborhood);
  const category = params.get('category');
  const selectClass = 'bg-background rounded border px-2 text-sm h-11 min-w-0';
  const prices = [...new Set(listings.map(p => p.price_level).filter(price => price !== null))].sort();
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1.25fr] gap-2">
        <select className={selectClass} aria-label={es ? 'Zona' : 'Area'} value={area?.slug || ''}
          onChange={e => update('neighborhood', e.target.value)}>
          <option value="">{es ? 'Todas las zonas' : 'All areas'}</option>
          {neighborhoods.map(n => <option key={n.id} value={n.slug}>{n.name}</option>)}
        </select>
        <select className={selectClass} aria-label={es ? 'Precio' : 'Price'} value={params.get('price') || ''}
          onChange={e => update('price', e.target.value)}>
          <option value="">{es ? 'Precio' : 'Any price'}</option>
          {prices.map(price => <option key={price} value={price}>{'$'.repeat(price)}</option>)}
        </select>
        <RatingFilter value={params.get('rating') || ''} onChange={value => update('rating', value)} />
        <select className={selectClass} aria-label={es ? 'Ordenar por' : 'Sort by'} value={params.get('sort') || ''}
          onChange={e => update('sort', e.target.value)}>
          <option value="">{es ? 'Recomendados' : 'Recommended'}</option>
          <option value="rating">{es ? 'Mejor puntuación' : 'Highest rated'}</option>
          <option value="reviews">{es ? 'Más reseñas' : 'Most reviewed'}</option>
          <option value="newest">{es ? 'Más recientes' : 'Newest'}</option>
          <option value="name">{es ? 'Nombre A–Z' : 'Name A–Z'}</option>
        </select>
      </div>
      {(['amenities', 'subcategories'] as const).map(key => {
        const choices = listings.filter(b => !category || category === b.category).flatMap(b => b[key] ?? []);
        const selected = params.get(key)?.split(',').filter(Boolean) ?? [];
        return <AmenitiesFilter key={key} choices={[...new Set([...choices, ...selected])].sort()} selected={selected}
          onChange={value => update(key, value)} />;
      })}
    </>
  );
}
