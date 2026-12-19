import { Bookmark } from 'lucide-react';
import { toast } from 'sonner';
import { useSavedStories } from '@/hooks/useSavedStories';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

export function SaveEvent({ id, showLabel = false }: { id: string; showLabel?: boolean }) {
  const { ids, account, loading, pending, change } = useSavedStories(false, 'event');
  const saved = ids.includes(id);
  const es = useLanguage().language === 'es';
  const label = saved ? (es ? 'Quitar de mi plan' : 'Remove from my plans') : (es ? 'Guardar evento' : 'Save event');
  const onDevice = !account || id.startsWith('listing-');
  async function toggle() {
    try {
      await change({ id, saved: !saved });
      if (saved) toast.success(es ? 'Evento eliminado de tu plan' : 'Removed from your plans');
      else toast.success(onDevice ? (es ? 'Guardado en este dispositivo' : 'Saved on this device') : (es ? 'Evento guardado' : 'Added to your plans'));
    } catch {
      toast.error(es ? 'No se pudo actualizar tu plan' : 'Unable to update your plans. Please try again.');
    }
  }
  return (
    <button type="button" aria-pressed={saved} aria-label={label} title={label}
      className={cn('inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-md text-sm font-semibold hover:bg-accent/10 hover:text-accent disabled:opacity-50',
        saved && 'text-accent', showLabel ? 'h-11 border px-4' : 'size-11')}
      disabled={loading || pending} onClick={toggle}>
      <Bookmark className={cn('size-[18px]', saved && 'fill-current')} />
      {showLabel && (saved ? (es ? 'Guardado' : 'Saved') : (es ? 'Guardar' : 'Save'))}
    </button>
  );
}
