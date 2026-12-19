import { createFileRoute } from '@tanstack/react-router';
import Page from '@/pages/admin/AdminBusinesses';

export const Route = createFileRoute('/admin/businesses')({
  ssr: false,
  head: () => ({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] }),
  component: Page,
});
