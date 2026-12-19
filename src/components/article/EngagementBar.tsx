import { useLocation, useNavigate } from '@/lib/navigation';
import { Link2, MessageCircle, Share2, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SaveStory } from '@/components/article/SaveStory';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { useVotes } from '@/hooks/useVotes';
import { cn } from '@/lib/utils';

interface EngagementBarProps {
  articleId: string;
  large: boolean;
  toggleSize: () => void;
}

export function EngagementBar({ articleId, large, toggleSize }: EngagementBarProps) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const es = language === 'es';
  const voting = useVotes('article', [articleId]);
  const selected = voting.votes[articleId] === 1;
  const { pathname } = useLocation();
  const url = (typeof window === 'undefined' ? '' : window.location.origin) + pathname;
  const encoded = encodeURIComponent(url);
  const thumbLabel = voting.error ? (es ? 'Reintentar' : 'Retry')
    : selected ? (es ? 'Me gusta' : 'Liked') : (es ? 'Me gusta' : 'Like');
  const sizeLabel = large ? (es ? 'Texto normal' : 'Standard text size') : (es ? 'Aumentar texto' : 'Increase text size');

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(es ? 'Enlace copiado' : 'Link copied');
    } catch {
      window.prompt(es ? 'Copia este enlace' : 'Copy this link', url);
    }
  }

  async function share() {
    try {
      await navigator.share({ title: document.title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
    }
  }

  function vote() {
    if (!user) return navigate('/auth/signin?redirect=' + encodeURIComponent(window.location.pathname));
    if (voting.error) return voting.retry();
    voting.cast({ id: articleId, value: 1 });
  }

  return (
    <div className="flex items-center gap-1 border-y py-1.5 text-sm font-medium sm:gap-3">
      <button onClick={vote} aria-label={thumbLabel} title={thumbLabel} aria-pressed={selected} disabled={voting.disabled}
        className={cn('inline-flex size-10 items-center justify-center gap-1.5 hover:text-accent sm:w-auto sm:px-2', selected && 'text-accent')}>
        <ThumbsUp size={17} fill={selected ? 'currentColor' : 'none'} />
        <span className="hidden sm:block">{thumbLabel}</span>
      </button>
      <a href="#comments" aria-label={t.article.comments} title={t.article.comments}
        className="inline-flex size-10 items-center justify-center gap-1.5 hover:text-accent sm:w-auto sm:px-2">
        <MessageCircle size={17} /><span className="hidden sm:block">{t.article.comments}</span>
      </a>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={t.article.share} title={t.article.share}
          className="inline-flex size-10 items-center justify-center gap-1.5 hover:text-accent sm:w-auto sm:px-2">
          <Share2 size={17} /><span className="hidden sm:block">{t.article.share}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={copy}><Link2 className="mr-2 size-4" />{es ? 'Copiar enlace' : 'Copy link'}</DropdownMenuItem>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && <DropdownMenuItem onSelect={share}>{t.article.share}…</DropdownMenuItem>}
          <DropdownMenuItem asChild>
            <a target="_blank" rel="noopener noreferrer" href={'https://www.facebook.com/sharer/sharer.php?u=' + encoded}>Facebook</a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a target="_blank" rel="noopener noreferrer" href={'https://twitter.com/intent/tweet?url=' + encoded}>X</a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <button aria-pressed={large} onClick={toggleSize} title={sizeLabel} aria-label={sizeLabel}
        className={cn('ml-auto size-10 rounded-full font-editorial text-xl hover:text-accent', large && 'bg-muted text-accent')}>Aa</button>
      <SaveStory article={{ id: articleId }} showLabel className="px-2 sm:px-3" />
    </div>
  );
}
