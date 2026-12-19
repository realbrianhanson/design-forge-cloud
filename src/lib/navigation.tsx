import { forwardRef, useCallback, useMemo, type AnchorHTMLAttributes } from 'react';
import { Link as RouterLink, useLocation as useRouterLocation, useNavigate as useRouterNavigate, useParams as useRouterParams } from '@tanstack/react-router';

type Destination = string | { pathname: string; search: string };
type Options = { replace?: boolean; state?: { directory?: string } };
declare module '@tanstack/react-router' {
  interface HistoryState { directory?: string }
}

// Retain the site's plain query strings, including ZIP codes and nested return URLs.
function destination(to: Destination) {
  const target = typeof to === 'string' ? to : to.pathname + '?' + to.search.replace(/^\?/, '');
  const [url, hash] = target.split('#', 2);
  const i = url.indexOf('?');
  return {
    to: i < 0 ? url : url.slice(0, i),
    hash: hash || '',
    search: i < 0 ? {} : Object.fromEntries(new URLSearchParams(url.slice(i + 1))),
  };
}

export const Link = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & Options & { to: Destination }>(
  function Link({ to, ...props }, ref) {
    return <RouterLink ref={ref} {...destination(to)} {...props} />;
  },
);

export function useLocation() {
  const location = useRouterLocation();
  return { ...location, search: location.searchStr, hash: location.hash ? '#' + location.hash : '' };
}

export function useParams<T = { slug?: string }>() {
  const params = useRouterParams({ strict: false });
  return params as T;
}

export function useNavigate() {
  const navigate = useRouterNavigate();
  return useCallback((to: Destination, options?: Options) => {
    void navigate({ ...destination(to), ...options });
  }, [navigate]);
}

export function useSearchParams() {
  const navigate = useRouterNavigate();
  const { pathname, searchStr } = useRouterLocation();
  const params = useMemo(() => new URLSearchParams(searchStr), [searchStr]);
  const setParams = useCallback((next: URLSearchParams | Record<string, string>, options?: Options) => {
    void navigate({ to: pathname, search: Object.fromEntries(new URLSearchParams(next)), resetScroll: false, ...options });
  }, [navigate, pathname]);
  return [params, setParams] as const;
}
