import type { QueryClient } from '@tanstack/react-query';

type PageRequest = {
  context: { queryClient: QueryClient };
  location: { pathname: string; searchStr: string };
};

// On subsequent client navigations the page reuses its hydrated queries.
// The server loader never ships the rest of the site's queries to the browser.
export async function loadPublicPage({ context, location }: PageRequest) {
  if (import.meta.env.SSR) {
    const { loadPage } = await import('@/lib/pages.server');
    await loadPage(context.queryClient, location.pathname, location.searchStr);
  }
}
