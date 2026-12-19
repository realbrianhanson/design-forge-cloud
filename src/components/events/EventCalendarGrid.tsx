import { addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { dayKey, localDay, easternInstant, overlaps, type EventRow } from '@/lib/eventTime';

interface Props {
  events: EventRow[];
  selectedDate: Date | null;
  currentMonth: Date;
  onMonthChange: (month: Date) => void;
  onDateSelect: (date: Date) => void;
}

export function EventCalendarGrid({ events, selectedDate, currentMonth, onMonthChange, onDateSelect }: Props) {
  const es = useLanguage().language === 'es';
  const locale = es ? 'es-US' : 'en-US';
  const today = localDay();
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(currentMonth)), end: endOfWeek(endOfMonth(currentMonth)) });
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between">
        <h2 className="font-editorial text-2xl font-bold capitalize">
          {currentMonth.toLocaleDateString(locale, {month: 'long', year:'numeric'})}
        </h2>
        <div className="flex items-center">
          <Button variant="ghost" size="sm" onClick={() => onDateSelect(today)}>{es ? 'Hoy' : 'Today'}</Button>
          <Button variant="ghost" size="icon" aria-label={es ? 'Mes anterior' : 'Previous month'}
            disabled={isSameMonth(currentMonth, today)}
            onClick={() => onMonthChange(addMonths(currentMonth, -1))}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" aria-label={es ? 'Mes siguiente' : 'Next month'}
            onClick={() => onMonthChange(addMonths(currentMonth, 1))}><ChevronRight /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b border-l">
        {(es ? ['Do','Lu','Ma','Mi','Ju','Vi','Sá'] : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map(d =>
          <span key={d} className="border-r border-t bg-muted py-2 text-center text-xs font-bold text-muted-foreground">{d}</span>)}
        {days.map(day => {
          const start = easternInstant(dayKey(day))!;
          const until = easternInstant(dayKey(addDays(day, 1)))!;
          const count = events.filter(e => overlaps(e, start, until)).length;
          const active = !!selectedDate && isSameDay(day, selectedDate);
          return (
            <button key={dayKey(day)} type="button" className={cn(
              'flex h-14 flex-col items-center justify-center border-r border-t text-sm font-medium sm:h-20',
              active ? 'bg-accent text-white' : 'enabled:hover:bg-muted',
              !isSameMonth(day, currentMonth) && !active && 'text-muted-foreground',
              day < today && 'bg-muted/40 text-muted-foreground/70',
              isSameDay(day, today) && !active && 'ring-2 ring-inset ring-accent')}
              disabled={day < today} aria-pressed={active} aria-current={isSameDay(day, today) ? 'date' : undefined}
              aria-label={`${day.toLocaleDateString(locale,{month:'long',day:'numeric'})}, ${count} ${es ? 'evento' : 'event'}${count === 1 ? '' : 's'}`}
              onClick={() => onDateSelect(day)}>
              {format(day, 'd')}
              <span className={cn('mt-1 h-4 min-w-4 rounded-sm px-1 text-[11px] font-bold leading-4',
                count && (active ? 'bg-white text-accent' : 'bg-accent/10 text-accent'))}>
                {count || ''}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
