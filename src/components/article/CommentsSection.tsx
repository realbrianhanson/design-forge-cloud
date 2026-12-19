import { useState } from 'react';
import { Link, useLocation } from '@/lib/navigation';
import { Reply, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { usePostComment, type ArticleComment } from '@/hooks/useComments';
import { useVotes } from '@/hooks/useVotes';
import { storyDate } from '@/lib/storyPresentation';
import { cn } from '@/lib/utils';

interface CommentsSectionProps {
  articleId: string;
  comments: ArticleComment[];
  isLoading: boolean;
  error: boolean;
  retry: () => void;
}

function CommentForm({ articleId, parentId, close }: {
  articleId: string;
  parentId?: string;
  close?: () => void;
}) {
  const [body, setBody] = useState('');
  const { language } = useLanguage();
  const es = language === 'es';
  const post = usePostComment(articleId);
  const label = parentId ? (es ? 'Responder' : 'Post reply') : (es ? 'Publicar comentario' : 'Post comment');
  return (
    <form className="mt-4" onSubmit={event => {
      event.preventDefault();
      if (post.isPending || !body.trim()) return;
      post.mutate({ body, parentId }, { onSuccess: () => { setBody(''); close?.(); } });
    }}>
      <Textarea
        aria-label={label} maxLength={2000} value={body} disabled={post.isPending}
        onChange={event => setBody(event.target.value)}
        placeholder={es ? 'Escribe un comentario público…' : 'Write a public comment…'}
      />
      {post.isError && <p role="alert" className="mt-2 text-sm text-red-700">
        {es ? 'No se pudo publicar. Inténtalo de nuevo.' : 'We couldn’t post this. Please try again.'}
      </p>}
      <div className="mt-2 flex items-center justify-end gap-3">
        {close && <Button variant="ghost" type="button" disabled={post.isPending} onClick={close}>{es ? 'Cancelar' : 'Cancel'}</Button>}
        <Button type="submit" disabled={!body.trim() || post.isPending}>
          {post.isPending ? (es ? 'Publicando…' : 'Posting…') : label}
        </Button>
      </div>
    </form>
  );
}

function CommentItem({ articleId, comment, voting }: {
  articleId: string;
  comment: ArticleComment;
  voting: ReturnType<typeof useVotes>;
}) {
  const [replying, setReplying] = useState(false);
  const { user, profile } = useAuth();
  const { language } = useLanguage();
  const es = language === 'es';
  const isMine = user?.id === comment.author_id;
  const author = isMine
    ? [profile?.id === user.id && profile.display_name, es ? 'Tú' : 'You'].filter(Boolean).join(' · ')
    : (es ? 'Lector ' : 'Reader ') + comment.reader;

  return (
    <div className="py-5">
      <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
        <span className="font-semibold">{author}</span>
        <time className="text-xs text-muted-foreground" dateTime={comment.created_at}>{storyDate(comment.created_at, language)}</time>
      </div>
      <p className="mt-1 whitespace-pre-wrap text-foreground">{comment.body}</p>
      {user && (
        <div className="mt-1 flex items-center text-muted-foreground">
          {([1, -1] as const).map(value => {
            const Icon = value === 1 ? ThumbsUp : ThumbsDown;
            const selected = voting.votes[comment.id] === value;
            return (
              <button key={value} className={cn('grid size-10 place-items-center hover:text-accent', selected && 'text-accent')}
                disabled={voting.disabled || voting.error} aria-pressed={selected}
                aria-label={value === 1 ? (es ? 'Votar a favor' : 'Upvote comment') : (es ? 'Votar en contra' : 'Downvote comment')}
                onClick={() => voting.cast({ id: comment.id, value })}>
                <Icon size={16} fill={selected ? 'currentColor' : 'none'} />
              </button>
            );
          })}
          {!comment.parent_id && <button className="ml-2 flex h-10 items-center gap-1.5 text-sm hover:text-accent"
            aria-expanded={replying} onClick={() => setReplying(!replying)}>
            <Reply size={16} />{es ? 'Responder' : 'Reply'}
          </button>}
        </div>
      )}
      {replying && user && <CommentForm articleId={articleId} parentId={comment.id} close={() => setReplying(false)} />}
      {!!comment.replies?.length && <div className="divide-y border-l-2 pl-4 sm:pl-7">
        {comment.replies.map(reply => <CommentItem key={reply.id} articleId={articleId} comment={reply} voting={voting} />)}
      </div>}
    </div>
  );
}

function threadIds(items: ArticleComment[]): string[] {
  return items.flatMap(item => [item.id, ...threadIds(item.replies || [])]);
}

export function CommentsSection({ articleId, comments, isLoading, error, retry }: CommentsSectionProps) {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { pathname } = useLocation();
  const es = language === 'es';
  const ids = threadIds(comments);
  const voting = useVotes('comment', ids);
  const [newest, setNewest] = useState(true);
  const sorted = newest ? comments : [...comments].reverse();

  return (
    <section id="comments" className="mt-10 border-t-2 border-primary pt-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-editorial text-2xl font-bold">{t.article.comments} {ids.length > 0 && '(' + ids.length + ')'}</h2>
        {comments.length > 1 && (
          <select value={newest ? 'new' : 'old'} className="border-b bg-white py-2 text-sm"
            aria-label={es ? 'Ordenar comentarios' : 'Sort comments'} onChange={event => setNewest(event.target.value === 'new')}>
            <option value="new">{es ? 'Más recientes' : 'Newest first'}</option>
            <option value="old">{es ? 'Más antiguos' : 'Oldest first'}</option>
          </select>
        )}
      </header>
      {user ? <CommentForm articleId={articleId} /> : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-muted p-4">
          <p className="text-sm">{es ? 'Inicia sesión para unirte a la conversación.' : 'Sign in to join the discussion.'}</p>
          <Button asChild><Link to={'/auth/signin?redirect=' + encodeURIComponent(pathname + '#comments')}>{t.nav.signIn}</Link></Button>
        </div>
      )}
      {isLoading && <p role="status" className="mt-4 text-sm">{t.news.loading}</p>}
      {(error || voting.error) && <p role="alert" className="mt-4 text-sm">
        {es ? 'No se pudo cargar la conversación.' : 'The discussion couldn’t fully load.'}{' '}
        <button className="text-accent underline" onClick={() => error ? retry() : voting.retry()}>{es ? 'Reintentar' : 'Retry'}</button>
      </p>}
      <div className="mt-2 divide-y">
        {sorted.map(comment => <CommentItem key={comment.id} articleId={articleId} comment={comment} voting={voting} />)}
      </div>
    </section>
  );
}
