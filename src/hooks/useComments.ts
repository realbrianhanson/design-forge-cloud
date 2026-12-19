import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

export interface ArticleComment {
  id: string;
  body: string;
  author_id: string;
  reader: number;
  upvotes: number;
  downvotes: number;
  created_at?: string;
  parent_id: string | null;
  replies: ArticleComment[];
}

// Fetch comments for an article
export const useArticleComments = (articleId: string) => {
  return useQuery({
    queryKey: ['comments', 'article', articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          body,
          author_id,
          upvotes,
          downvotes,
          created_at,
          parent_id
        `)
        .eq('content_type', 'article')
        .eq('content_id', articleId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Organize into nested structure
      const commentsMap = new Map<string, ArticleComment>();
      const topLevelComments: ArticleComment[] = [];

      // Profile reads are restricted under RLS. Use a thread-local label for each
      // reader. The current user's own profile is supplied by the auth context.
      const readers = new Map<string, number>();
      for (const comment of [...data].reverse()) {
        if (!readers.has(comment.author_id)) readers.set(comment.author_id, readers.size + 1);
      }
      data.forEach((comment) => {
        commentsMap.set(comment.id, {
          ...comment,
          created_at: comment.created_at ?? undefined,
          reader: readers.get(comment.author_id)!,
          upvotes: comment.upvotes ?? 0,
          downvotes: comment.downvotes ?? 0,
          replies: [],
        });
      });

      // Second pass: organize into hierarchy
      data.forEach((comment) => {
        const commentObj = commentsMap.get(comment.id)!;
        if (comment.parent_id) {
          const parent = commentsMap.get(comment.parent_id);
          if (parent) parent.replies.push(commentObj);
          else topLevelComments.push(commentObj);
        } else {
          topLevelComments.push(commentObj);
        }
      });

      return topLevelComments;
    },
    enabled: !!articleId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export function usePostComment(articleId: string) {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, parentId }: { body: string; parentId?: string }) => {
      if (!user || !body.trim() || body.length > 2000) throw new Error('Invalid comment');
      const { error } = await supabase.from('comments').insert({
        content_type: 'article',
        content_id: articleId,
        author_id: user.id,
        body: body.trim(),
        parent_id: parentId || null,
      });
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['comments', 'article', articleId] }),
  });
}

// Fetch comments for an event
export const useEventComments = (eventId: string) => {
  return useQuery({
    queryKey: ['comments', 'event', eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('content_type', 'event')
        .eq('content_id', eventId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!eventId,
  });
};

// Fetch comments for a business
export const useBusinessComments = (businessId: string) => {
  return useQuery({
    queryKey: ['comments', 'business', businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('content_type', 'business')
        .eq('content_id', businessId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!businessId,
  });
};
