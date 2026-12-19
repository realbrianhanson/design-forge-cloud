import { useLanguage } from '@/hooks/useLanguage';
import { categoryName } from '@/lib/publicBusiness';
import { cn } from '@/lib/utils';

interface CategoryTabsProps {
  categories: string[];
  counts: Map<string, number>;
  total: number;
  selectedCategory: string;
  onCategorySelect: (value: string) => void;
}

export function CategoryTabs({ categories, counts, total, selectedCategory, onCategorySelect }: CategoryTabsProps) {
  const es = useLanguage().language === 'es';
  const choices = ['', ...categories].map(key => ({
    key,
    label: key ? categoryName(key, es) : (es ? 'Todos' : 'All places'),
    count: key ? counts.get(key) || 0 : total,
  }));
  return (
    <div className="flex flex-wrap items-center gap-x-5 lg:gap-x-8 border-y my-5 py-1">
      {choices.map(({ key, label, count }) => (
        <button key={key} type="button" aria-pressed={selectedCategory === key} onClick={() => onCategorySelect(key)}
          className={cn('inline-flex items-baseline gap-1.5 min-h-10 py-2.5 text-sm font-semibold border-b-2 hover:text-accent',
            selectedCategory === key ? 'text-accent border-accent' : 'border-transparent')}>
          {label}
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{count}</span>
        </button>
      ))}
    </div>
  );
}
