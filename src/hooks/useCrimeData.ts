import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type CrimeIncident = {
  id: string;
  incident_number: string;
  incident_type: string;
  incident_category: 'violent' | 'property' | 'other' | null;
  description: string | null;
  occurred_at: string | null;
  reported_at: string | null;
  address: string | null;
  neighborhood_id: string | null;
  latitude: number | null;
  longitude: number | null;
  zone: string | null;
  status: string | null;
  created_at: string | null;
};

export type CrimeFilters = {
  dateRange: 'day' | 'week' | 'month' | 'custom';
  startDate?: Date;
  endDate?: Date;
  categories: ('violent' | 'property' | 'other')[];
  incidentTypes: string[];
  neighborhoodId?: string;
};

export type CrimeStats = {
  total: number;
  violent: number;
  property: number;
  other: number;
  previousTotal?: number;
  trendPercent?: number;
};

// Existing demo records use source_url = "sample-data" and raw_data.generated = true.
// Filter at the database boundary so they can never appear in totals or downloads.
export const sourcedIncidents = () => supabase
  .from('crime_incidents')
  .select('id, incident_number, incident_type, incident_category, description, occurred_at, reported_at, address, neighborhood_id, latitude, longitude, zone, status, created_at, source_url')
  .like('source_url', 'https://%')
  .or('raw_data->>generated.is.null,raw_data->>generated.eq.false')
  .lte('occurred_at', new Date().toISOString());

export function useCrimeIncidents(filters: CrimeFilters) {
  return useQuery({
    queryKey: ['crime-incidents', filters],
    queryFn: async () => {
      const days = { day: 1, week: 7, month: 30, custom: 7 }[filters.dateRange];
      const start = filters.startDate ?? new Date(Date.now() - days * 86400000);
      let query = sourcedIncidents()
        .gte('occurred_at', start.toISOString())
        .order('occurred_at', { ascending: false })
        .limit(1000);

      if (filters.endDate) query = query.lte('occurred_at', filters.endDate.toISOString());
      if (filters.categories.length < 3) query = query.in('incident_category', filters.categories);
      if (filters.incidentTypes.length) query = query.in('incident_type', filters.incidentTypes);
      if (filters.neighborhoodId) query = query.eq('neighborhood_id', filters.neighborhoodId);

      const { data, error } = await query;
      if (error) throw error;
      return data as CrimeIncident[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function displayedStats(rows: { incident_category: string | null }[]): CrimeStats {
  const violent = rows.filter(row => row.incident_category === 'violent').length;
  const property = rows.filter(row => row.incident_category === 'property').length;
  return { total: rows.length, violent, property, other: rows.length - violent - property };
}

export function useCrimeIncidentTypes() {
  return useQuery({
    queryKey: ['crime-incident-types'],
    queryFn: async () => {
      const { data, error } = await supabase.from('crime_incidents')
        .select('incident_type')
        .like('source_url', 'https://%')
        .or('raw_data->>generated.is.null,raw_data->>generated.eq.false')
        .gte('occurred_at', new Date(Date.now() - 30 * 86400000).toISOString())
        .lte('occurred_at', new Date().toISOString())
        .order('occurred_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return [...new Set(data.map(row => row.incident_type).filter(Boolean))].sort();
    },
    staleTime: 30 * 60 * 1000,
  });
}
