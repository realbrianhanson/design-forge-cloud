import { queryOptions, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PUBLIC_BUSINESS_COLUMNS, sanitizeBusiness } from '@/lib/publicBusiness';

import { featuredBusinessKey, fetchFeaturedBusinesses } from '@/lib/featuredBusiness';

export { featuredBusinessKey, fetchFeaturedBusinesses };

export const useFeaturedBusinesses = (limit = 4) => useQuery({
  queryKey: featuredBusinessKey(limit),
  queryFn: () => fetchFeaturedBusinesses(supabase, limit),
  staleTime: 600_000,
});

export const businessOptions = (slug: string) => queryOptions({
  queryKey: ['business', slug],
  queryFn: async () => {
    const field = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(slug) ? 'id' : 'slug';
    const { data, error } = await supabase
      .from('businesses')
      .select(PUBLIC_BUSINESS_COLUMNS)
      .eq(field, slug)
      .eq('status', 'active')
      .maybeSingle();

    if (error) throw error;
    return data ? sanitizeBusiness(data) : null;
  },
  enabled: !!slug,
});

export const useBusiness = (slug: string) => useQuery(businessOptions(slug));

// Authenticated detail pages may show a phone number. Never include it in public listings or JSON-LD.
export const useBusinessPhone = (id?: string, userId?: string) => useQuery({
  queryKey: ['business-phone', id, userId],
  enabled: !!id && !!userId,
  gcTime: 0,
  retry: false,
  queryFn: async () => {
    const { data, error } = await supabase.from('businesses')
      .select('phone').eq('id', id!).eq('status', 'active').maybeSingle();
    if (error) throw error;
    return data?.phone ?? null;
  },
});

export const useBusinessCategories = () => useQuery({
  queryKey: ['business-categories'],
  queryFn: async () => {
    const { data, error } = await supabase.from('business_categories')
      .select('*').order('display_order', { ascending: true });
    if (error) throw error;
    return data;
  },
  staleTime: 3_600_000,
});
