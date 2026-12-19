import { Bookmark } from 'lucide-react';
import { useNavigate } from '@/lib/navigation';
import { toast } from 'sonner';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedStories } from '@/hooks/useSavedStories';
import { cn } from '@/lib/utils';

interface SaveStoryProps {
  article: { id: string };
  className?: string;
  showLabel?: boolean;
  deviceOnly?: boolean;
}

export function SaveStory({ article, className, showLabel, deviceOnly }: SaveStoryProps) {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { ids, account, pending, loading, error, retry, change } = useSavedStories(deviceOnly);
  const saved = ids.includes(article.id);
  const es = language === 'es';
  const label = error ? (es ? 'Reintentar cargar guardados' : 'Retry loading saved stories')
    : saved ? (es ? 'Quitar de guardados' : 'Remove from saved stories')
    : (es ? 'Guardar artículo' : 'Save story');

  async function toggle() {
    if (error) return retry();
    try {
      await change({ id: article.id, saved: !saved });
      if (saved) {
        toast.success(es ? 'Artículo eliminado de guardados' : 'Story removed from saved');
      } else {
        const message = account
          ? (es ? 'Guardado en tu cuenta' : 'Saved to your account')
          : (es ? 'Guardado en este dispositivo' : 'Saved on this device');
        toast.success(message, {
          action: { label: es ? 'Ver' : 'View saved', onClick: () => navigate('/saved') },
        });
      }
    } catch {
      toast.error(es ? 'No se pudo actualizar la lista. Inténtalo de nuevo.' : 'Unable to update saved stories. Please try again.');
    }
  }

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={saved}
      disabled={loading || pending}
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();
        void toggle();
      }}
      className={cn(
        'relative inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full transition-colors hover:bg-muted hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50',
        saved && 'text-accent', className
      )}
    >
      <Bookmark className="size-[18px]" fill={saved ? 'currentColor' : 'none'} aria-hidden />
      {showLabel && <span>{saved ? (es ? 'Guardado' : 'Saved') : (es ? 'Guardar' : 'Save')}</span>}
    </button>
  );
}
