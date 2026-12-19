import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { routeTree } from './routeTree.gen';

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: import.meta.env.SSR ? false : 1 } },
  });
  const router = createRouter({
    routeTree, context: { queryClient }, scrollRestoration: true, trailingSlash: 'never',
    parseSearch: raw => Object.fromEntries(new URLSearchParams(raw)),
    stringifySearch: params => {
      const query = new URLSearchParams(params).toString();
      return query ? '?' + query : '';
    },
    defaultErrorComponent: () => (
      <main className="container-news py-20">
        <title>Temporarily unavailable | 904News</title>
        <h1 className="font-editorial text-4xl font-bold">We couldn’t load this page.</h1>
        <p className="mt-4">Please refresh or <a className="underline" href="/">return to 904News</a>.</p>
      </main>
    ),
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module '@tanstack/react-router' {
  interface Register { router: ReturnType<typeof getRouter> }
}
