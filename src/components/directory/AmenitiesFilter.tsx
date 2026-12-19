import { Check } from 'lucide-react';

interface AmenitiesFilterProps {
  choices: string[];
  selected: string[];
  onChange: (value: string) => void;
}

export function AmenitiesFilter({ choices, selected, onChange }: AmenitiesFilterProps) {
  if (!choices.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {choices.map(value => {
        const active = selected.includes(value);
        return (
          <button type="button" key={value} aria-pressed={active} onClick={() => onChange(
            (active ? selected.filter(a => a !== value) : [...selected, value]).join(',')
          )} className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm capitalize aria-pressed:border-accent aria-pressed:text-accent">
            {active && <Check className="size-4" />}{value.replace(/[-_]/g, ' ')}
          </button>
        );
      })}
    </div>
  );
}
