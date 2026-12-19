import { queryOptions, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness, type Business } from '@/lib/publicBusiness';

// List, map, counts and filters share one snapshot. Fetch in deterministic batches
// so that results beyond PostgREST's default row cap are still discoverable.
export function businessDirectoryOptions(enabled = true) {
  return queryOptions({
    queryKey: ['public-business-directory'],
    enabled,
    staleTime: 600_000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const rows: Business[] = [];
      const size = 500;
      for (;;) {
        const { data, error, count } = await supabase.from('businesses')
          .select(PUBLIC_BUSINESS_COLUMNS, { count: 'exact' })
          .eq('status', 'active')
          .order('id')
          .range(rows.length, rows.length + size - 1)
          .abortSignal(signal);
        if (error) throw error;
        rows.push(...data.map(sanitizeBusiness));
        if (!data.length || (count != null ? rows.length >= count : data.length < size)) break;
      }
      return rows;
    },
  });
}

export function useBusinessDirectory(enabled = true) {
  return useQuery(businessDirectoryOptions(enabled));
}
