import { useState } from 'react';
import { Link } from '@/lib/navigation';
import { X } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';
import { useLanguage } from '@/hooks/useLanguage';
import { cleanStoryText } from '@/lib/storyPresentation';

const key = '904-dismissed-breaking';

export function BreakingNewsBanner({ article }: { article: Tables<'articles'> | null }) {
  const { t } = useLanguage();
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  if (!article || dismissed === article.id || !article.published_at ||
    Date.now() - Date.parse(article.published_at) >= 24 * 3600000) return null;
  return <div className="bg-red-800 text-white">
    <div className="container-news flex items-center justify-between gap-3">
      <Link to={'/news/' + encodeURIComponent(article.slug || article.id)} className="py-2 text-sm hover:underline">
        <strong className="mr-3">{t.article.breakingNews}</strong>{cleanStoryText(article.title)}
      </Link>
      <button className="p-2" onClick={() => {
        setDismissed(article.id);
        try { localStorage.setItem(key, article.id); } catch { /* Session only */ }
      }} aria-label={t.common.close}><X size={18}/></button>
    </div>
  </div>;
}
