import { queryOptions, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subHours } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { eventPicks } from '@/lib/eventPicks';
import { overlaps, type EventRow } from '@/lib/eventTime';

type Listing = EventRow & { area?: string };
const PAGE_SIZE = 200;

function fetchUpcoming(now: Date, offset: number, size: number) {
  const since = now.toISOString();
  return supabase.from('events').select('*')
    .eq('status', 'approved')
    .or(`start_time.gte.${since},end_time.gt.${since}`)
    .order('start_time', { ascending: true }).order('id')
    .range(offset, offset + size - 1);
}

export function upcomingEventsOptions(limit = 4) {
  return queryOptions({
    queryKey: ['upcoming-events', limit],
    queryFn: async (): Promise<Listing[]> => {
      const now = new Date();
      const { data, error } = await fetchUpcoming(now, 0, limit);
      if (error) throw error;
      return data.length ? data : eventPicks.filter(e => overlaps(e, now)).slice(0, limit);
    },
    staleTime: 60000, refetchInterval: 5 * 60000,
  });
}

export function useUpcomingEvents(limit = 4) {
  return useQuery(upcomingEventsOptions(limit));
}

// One collection feeds the filters, calendar, itinerary and venue map. Fetch
// successive pages only on the events route, not on the home page.
export function eventListingsOptions() {
  return queryOptions({
    queryKey: ['events', 'listings'],
    queryFn: async (): Promise<Listing[]> => {
      const now = new Date();
      const rows: Listing[] = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await fetchUpcoming(now, offset, PAGE_SIZE);
        if (error) throw error;
        rows.push(...data);
        if (data.length < PAGE_SIZE) break;
      }
      return rows.length ? rows : eventPicks.filter(e => overlaps(e, now));
    },
    retry: 1, staleTime: 60000, refetchInterval: 5 * 60000,
  });
}

export function useEventListings() {
  return useQuery(eventListingsOptions());
}

export function eventOptions(slugOrId: string) {
  return queryOptions({
    queryKey: ['event', slugOrId],
    queryFn: async (): Promise<Listing | null> => {
      const pick = eventPicks.find(e => e.slug === slugOrId);
      if (pick) return pick;
      const column = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(slugOrId) ? 'id' : 'slug';
      const { data, error } = await supabase.from('events').select('*')
        .eq(column, slugOrId).eq('status', 'approved').maybeSingle();
      if (error) throw error;
      return data;
    },
    retry: 1, enabled: !!slugOrId,
  });
}

export function useEvent(slugOrId: string) {
  return useQuery(eventOptions(slugOrId));
}

export function useSimilarEvents(category: string, excludeId: string, limit = 4) {
  return useQuery({
    queryKey: ['similar-events', category, excludeId, limit],
    queryFn: async (): Promise<Listing[]> => {
      const now = new Date();
      let query = supabase.from('events').select('*')
        .eq('status', 'approved').eq('category', category)
        .gte('start_time', now.toISOString()).order('start_time').limit(limit);
      if (!excludeId.startsWith('listing-')) query = query.neq('id', excludeId);
      const { data, error } = await query;
      if (error) throw error;
      return data.length ? data : eventPicks.filter(e => e.id !== excludeId && e.category === category && overlaps(e, now)).slice(0, limit);
    },
    enabled: !!category && !!excludeId, staleTime: 60000,
  });
}

// Set event reminder
export const useSetEventReminder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ eventId, eventStartTime }: { eventId: string; eventStartTime: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Remind 24 hours before event
      const remindAt = subHours(new Date(eventStartTime), 24);

      const { error } = await supabase
        .from('event_reminders')
        .upsert({
          user_id: user.id,
          event_id: eventId,
          remind_at: remindAt.toISOString(),
          reminded: false,
        }, { onConflict: 'user_id,event_id' });

      if (error) throw error;
    },
    onSuccess: (_, { eventId }) => {
      queryClient.invalidateQueries({ queryKey: ['event-reminder', eventId] });
      queryClient.invalidateQueries({ queryKey: ['event-reminders'] });
    },
  });
};

// Check if user has reminder for event
export const useEventReminder = (eventId: string) => {
  return useQuery({
    queryKey: ['event-reminder', eventId],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('event_reminders')
        .select('*')
        .eq('user_id', user.id)
        .eq('event_id', eventId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });
};

// Remove event reminder
export const useRemoveEventReminder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (eventId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('event_reminders')
        .delete()
        .eq('user_id', user.id)
        .eq('event_id', eventId);

      if (error) throw error;
    },
    onSuccess: (_, eventId) => {
      queryClient.invalidateQueries({ queryKey: ['event-reminder', eventId] });
      queryClient.invalidateQueries({ queryKey: ['event-reminders'] });
    },
  });
};
