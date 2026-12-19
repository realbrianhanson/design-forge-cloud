import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/settings/NeighborhoodSettings';

export const Route = createFileRoute('/settings/neighborhoods')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
