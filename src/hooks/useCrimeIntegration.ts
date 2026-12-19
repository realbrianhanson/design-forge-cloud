import { useQuery } from '@tanstack/react-query';
import { displayedStats, sourcedIncidents } from '@/hooks/useCrimeData';

export function useNeighborhoodCrimeStats(neighborhoodId: string | undefined, days = 7) {
  return useQuery({
    queryKey: ['sourced-neighborhood-crime', neighborhoodId, days],
    queryFn: async () => {
      const { data, error } = await sourcedIncidents()
        .eq('neighborhood_id', neighborhoodId!)
        .gte('occurred_at', new Date(Date.now() - days * 86400000).toISOString())
        .order('occurred_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return { stats: displayedStats(data) };
    },
    enabled: !!neighborhoodId,
    staleTime: 10 * 60 * 1000,
  });
}

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
export function useDailyCrimeDigest(date = new Date()) {
  const day = localDate.format(date);
  return useQuery({
    queryKey: ['daily-crime-digest', day],
    queryFn: async () => {
      // Cover both Eastern offsets, then compare the reported local calendar day.
      const { data, error } = await sourcedIncidents()
        .gte('occurred_at', day + 'T00:00:00-04:00')
        .lte('occurred_at', day + 'T23:59:59.999-05:00')
        .order('occurred_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      const reports = data.filter(row => row.occurred_at && localDate.format(new Date(row.occurred_at)) === day);
      return { date, ...displayedStats(reports) };
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useRelatedCrimeIncident(incidentId: string | null | undefined) {
  return useQuery({
    queryKey: ['related-crime-incident', incidentId],
    queryFn: async () => {
      if (!incidentId) return null;
      const { data, error } = await sourcedIncidents().eq('id', incidentId).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!incidentId,
  });
}
