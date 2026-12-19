import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/Search';

export const Route = createFileRoute('/search')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
