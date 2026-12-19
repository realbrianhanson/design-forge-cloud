import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';

type Vote = { id: string; value: 1 | -1 };

// The votes table only exposes the current reader's votes. Don't invent public totals.
export function useVotes(type: 'article' | 'comment', ids: string[]) {
  const { user, isLoading } = useAuth();
  const { language } = useLanguage();
  const client = useQueryClient();
  const key = ['my-votes', user?.id, type, ids];
  const query = useQuery({
    queryKey: key,
    enabled: !!user && ids.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const votes: Record<string, number> = {};
      if (!user) return votes;
      for (let offset = 0; offset < ids.length; offset += 50) {
        const { data, error } = await supabase.from('votes').select('voteable_id,vote_type')
          .eq('user_id', user.id).eq('voteable_type', type).in('voteable_id', ids.slice(offset, offset + 50));
        if (error) throw error;
        for (const row of data) votes[row.voteable_id] = row.vote_type;
      }
      return votes;
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ id, value }: Vote) => {
      if (!user) throw new Error('Sign in to vote');
      const identity = { user_id: user.id, voteable_id: id, voteable_type: type };
      const next = query.data?.[id] === value ? 0 : value;
      const { error } = next
        ? await supabase.from('votes').upsert({ ...identity, vote_type: next }, { onConflict: 'user_id,voteable_type,voteable_id' })
        : await supabase.from('votes').delete().match(identity);
      if (error) throw error;
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, { ...query.data, [id]: next });
    },
    onError: () => toast.error(language === 'es' ? 'No se pudo registrar tu voto.' : 'Your vote could not be saved.'),
  });

  return {
    votes: query.data || {},
    disabled: isLoading || query.isLoading || mutation.isPending,
    error: query.isError,
    retry: query.refetch,
    cast: mutation.mutate,
  };
}
