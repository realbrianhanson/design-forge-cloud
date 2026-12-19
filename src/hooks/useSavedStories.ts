import { useMemo, useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type StoryPreview = Pick<Tables<'articles'>,
  'id' | 'slug' | 'title' | 'category' | 'source_name' | 'image_url' |
  'excerpt' | 'published_at' | 'created_at'
>;

type ItemType = 'article' | 'business' | 'event';

function createDeviceStore(key: string) {
  const changed = key + ':changed';
  let lastValue: string | null | undefined;
  let localIds: string[] = [];

  function snapshot() {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== lastValue) {
        lastValue = raw;
        const ids = JSON.parse(raw || '[]');
        localIds = Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
      }
    } catch {
      if (localIds.length) localIds = [];
    }
    return localIds;
  }

  function subscribe(notify: () => void) {
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === key) notify();
    };
    window.addEventListener('storage', sync);
    window.addEventListener(changed, notify);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(changed, notify);
    };
  }

  function save(id: string, saved: boolean) {
    localStorage.setItem(key, JSON.stringify(update(snapshot(), id, saved)));
    window.dispatchEvent(new Event(changed));
  }

  return { snapshot, subscribe, save };
}

const emptyIds: string[] = [];
const serverSnapshot = () => emptyIds;
const stores = {
  article: createDeviceStore('904news-saved-stories-v1'),
  business: createDeviceStore('904news-saved-businesses-v1'),
  event: createDeviceStore('904news-saved-events-v1'),
};

function update(ids: string[], id: string, saved: boolean) {
  const next = ids.filter(value => value !== id);
  if (saved) next.unshift(id);
  return next;
}

// Device and account lists stay separate. Logging in never uploads a guest's history.
export function useSavedStories(deviceOnly = false, itemType: ItemType = 'article') {
  const { user, isLoading } = useAuth();
  const account = deviceOnly ? undefined : user?.id;
  const queryKey = ['saved-items', itemType, account];
  const client = useQueryClient();
  const store = stores[itemType];
  const deviceIds = useSyncExternalStore(store.subscribe, store.snapshot, serverSnapshot);
  const query = useQuery({
    queryKey,
    enabled: !!account,
    staleTime: 60_000,
    queryFn: async () => {
      if (!account) return emptyIds;
      const { data, error } = await supabase.from('user_saved_items')
        .select('item_id').eq('item_type', itemType).eq('user_id', account)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data.map(item => item.item_id);
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      // Curated event IDs are not database UUIDs.
      if (!account || (itemType === 'event' && id.startsWith('listing-'))) {
        store.save(id, saved);
        return;
      }
      const row = { user_id: account, item_type: itemType, item_id: id };
      const { error } = saved
        ? await supabase.from('user_saved_items').upsert(row, {
            onConflict: 'user_id,item_type,item_id', ignoreDuplicates: true,
          })
        : await supabase.from('user_saved_items').delete().match(row);
      if (error) throw error;
      await client.cancelQueries({ queryKey });
      client.setQueryData<string[]>(queryKey, (ids = []) => update(ids, id, saved));
    },
  });

  const ids = useMemo(() => {
    if (!account) return deviceIds;
    if (itemType === 'event') {
      return [...deviceIds.filter(id => id.startsWith('listing-')), ...(query.data ?? [])];
    }
    return query.data ?? [];
  }, [account, deviceIds, itemType, query.data]);

  return {
    ids,
    hasDeviceStories: deviceIds.length > 0,
    account,
    loading: isLoading || query.isLoading,
    error: query.isError,
    retry: query.refetch,
    pending: mutation.isPending,
    change: mutation.mutateAsync,
  };
}

export function useSavedPreviews(ids: string[]) {
  return useQuery({
    queryKey: ['saved-story-previews', ids],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const stories = new Map<string, StoryPreview>();
      // Keep PostgREST 'in' URLs short, including for readers with large lists.
      for (let offset = 0; offset < ids.length; offset += 50) {
        const { data, error } = await supabase.from('articles')
          .select('id, slug, title, category, source_name, image_url, excerpt, published_at, created_at')
          .eq('status', 'active').in('id', ids.slice(offset, offset + 50))
          .or('published_at.is.null,published_at.lte.' + new Date().toISOString());
        if (error) throw error;
        for (const story of data) stories.set(story.id, story);
      }
      return stories;
    },
  });
}
