import type { ReactNode } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from '@tanstack/react-router';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/hooks/useAuth';
import { SearchModalProvider, useSearchModal } from '@/hooks/useSearchModal';
import { LanguageProvider } from '@/hooks/useLanguage';
import { SearchModal } from '@/components/search/SearchModal';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import NotFound from '@/pages/NotFound';
import sans from '@fontsource-variable/dm-sans/wght.css?url';
import serif from '@fontsource-variable/source-serif-4/standard.css?url';
import styles from '../index.css?url';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0, viewport-fit=cover' },
      { name: 'theme-color', content: '#0f172a' },
      { name: 'apple-mobile-web-app-title', content: '904News' },
      { name: 'mobile-web-app-capable', content: 'yes' },
    ],
    links: [
      { rel: 'stylesheet', href: sans },
      { rel: 'stylesheet', href: serif },
      { rel: 'stylesheet', href: styles },
      { rel: 'icon', type: 'image/svg+xml', href: '/mark.svg' },
      { rel: 'manifest', href: '/manifest.json' },
      { rel: 'apple-touch-icon', href: '/logo.webp' },
      { rel: 'alternate', type: 'application/rss+xml', title: '904News', href: 'https://904news.com/feed.xml' },
    ],
  }),
  shellComponent: Document,
  component: Outlet,
  notFoundComponent: NotFound,
});

function SearchOverlay() {
  const { isOpen, closeSearch } = useSearchModal();
  return <SearchModal isOpen={isOpen} onClose={closeSearch} />;
}

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        <ErrorBoundary>
          <AuthProvider>
            <LanguageProvider>
              <SearchModalProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <SearchOverlay />
                  {children}
                </TooltipProvider>
              </SearchModalProvider>
            </LanguageProvider>
          </AuthProvider>
        </ErrorBoundary>
        <Scripts />
      </body>
    </html>
  );
}
